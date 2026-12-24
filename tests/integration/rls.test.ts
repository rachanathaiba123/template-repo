import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
  throw new Error(
    "Integration tests need NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SERVICE_ROLE_KEY for a local Supabase stack. See docs/runbooks/database.md.",
  );
}

const runId = crypto.randomUUID();
const password = `Test-password-${runId}`;
const emailA = `rls-a-${runId}@example.test`;
const emailB = `rls-b-${runId}@example.test`;

const admin: SupabaseClient<Database> = createClient<Database>(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anon: SupabaseClient<Database> = createClient<Database>(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const userA: SupabaseClient<Database> = createClient<Database>(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const userB: SupabaseClient<Database> = createClient<Database>(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userAId = "";
let userBId = "";
let orgAId = "";
let orgBId = "";
let noteAId = "";
let noteBId = "";

async function createTestUser(email: string): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw new Error(`Could not create test user: ${error?.message ?? "unknown error"}`);
  }
  return data.user.id;
}

beforeAll(async () => {
  userAId = await createTestUser(emailA);
  userBId = await createTestUser(emailB);

  const signInA = await userA.auth.signInWithPassword({ email: emailA, password });
  const signInB = await userB.auth.signInWithPassword({ email: emailB, password });
  if (signInA.error || signInB.error) {
    throw new Error(
      `Could not sign in test users: ${signInA.error?.message ?? signInB.error?.message}`,
    );
  }

  const { data: orgA, error: orgAError } = await admin
    .from("organizations")
    .insert({ name: `Tenant A ${runId}`, created_by: userAId })
    .select("id")
    .single();
  const { data: orgB, error: orgBError } = await admin
    .from("organizations")
    .insert({ name: `Tenant B ${runId}`, created_by: userBId })
    .select("id")
    .single();
  if (orgAError || orgBError || !orgA || !orgB) {
    throw new Error(
      `Could not seed organizations: ${orgAError?.message ?? orgBError?.message ?? "missing row"}`,
    );
  }
  orgAId = orgA.id;
  orgBId = orgB.id;

  const { data: noteA, error: noteAError } = await admin
    .from("notes")
    .insert({
      organization_id: orgAId,
      author_id: userAId,
      title: "Tenant A private note",
      body: "Only tenant A members may read this.",
    })
    .select("id")
    .single();
  const { data: noteB, error: noteBError } = await admin
    .from("notes")
    .insert({
      organization_id: orgBId,
      author_id: userBId,
      title: "Tenant B private note",
      body: "Only tenant B members may read this.",
    })
    .select("id")
    .single();
  if (noteAError || noteBError || !noteA || !noteB) {
    throw new Error(
      `Could not seed notes: ${noteAError?.message ?? noteBError?.message ?? "missing row"}`,
    );
  }
  noteAId = noteA.id;
  noteBId = noteB.id;
});

afterAll(async () => {
  await admin.from("organizations").delete().in("id", [orgAId, orgBId].filter(Boolean));
  if (userAId) {
    await admin.auth.admin.deleteUser(userAId);
  }
  if (userBId) {
    await admin.auth.admin.deleteUser(userBId);
  }
});

describe("starter schema row level security", () => {
  it("denies anonymous table access", async () => {
    const notes = await anon.from("notes").select("*");
    expect(notes.error).not.toBeNull();
    expect(notes.data).toBeNull();

    const organizations = await anon.from("organizations").select("*");
    expect(organizations.error).not.toBeNull();
    expect(organizations.data).toBeNull();
  });

  it("scopes reads to organizations the user belongs to", async () => {
    const { data: orgs, error: orgError } = await userA.from("organizations").select("id, name");
    expect(orgError).toBeNull();
    expect(orgs?.map((org) => org.id)).toEqual([orgAId]);

    const { data: notes, error: noteError } = await userA
      .from("notes")
      .select("id, title, organization_id");
    expect(noteError).toBeNull();
    expect(notes).toHaveLength(1);
    expect(notes?.[0]).toMatchObject({ id: noteAId, organization_id: orgAId });

    const { data: memberships, error: membershipError } = await userA
      .from("memberships")
      .select("organization_id, user_id, role");
    expect(membershipError).toBeNull();
    expect(memberships).toEqual([{ organization_id: orgAId, user_id: userAId, role: "owner" }]);
  });

  it("allows members to create, update and delete their own notes", async () => {
    const { data: created, error: createError } = await userA
      .from("notes")
      .insert({ organization_id: orgAId, title: "My note", body: "First draft" })
      .select("id, author_id, body")
      .single();
    expect(createError).toBeNull();
    expect(created?.author_id).toBe(userAId);

    const { data: updated, error: updateError } = await userA
      .from("notes")
      .update({ body: "Updated body" })
      .eq("id", created?.id ?? "")
      .select("id, body")
      .single();
    expect(updateError).toBeNull();
    expect(updated?.body).toBe("Updated body");

    const { error: deleteError } = await userA
      .from("notes")
      .delete()
      .eq("id", created?.id ?? "");
    expect(deleteError).toBeNull();

    const { data: remaining } = await admin
      .from("notes")
      .select("id")
      .eq("id", created?.id ?? "");
    expect(remaining).toEqual([]);
  });

  it("blocks cross-tenant reads, writes and deletes", async () => {
    const { data: foreignNotes } = await userA.from("notes").select("*").eq("id", noteBId);
    expect(foreignNotes).toEqual([]);

    const { data: foreignOrgs } = await userA.from("organizations").select("*").eq("id", orgBId);
    expect(foreignOrgs).toEqual([]);

    const insertAttempt = await userA.from("notes").insert({
      organization_id: orgBId,
      author_id: userAId,
      title: "Cross-tenant insert",
    });
    expect(insertAttempt.error).not.toBeNull();

    const updateAttempt = await userA
      .from("notes")
      .update({ title: "Tampered" })
      .eq("id", noteBId)
      .select("id");
    expect(updateAttempt.data ?? []).toEqual([]);

    const deleteAttempt = await userA.from("notes").delete().eq("id", noteBId).select("id");
    expect(deleteAttempt.data ?? []).toEqual([]);

    const spoofedOrg = await userA
      .from("organizations")
      .insert({ name: "Spoofed tenant", created_by: userBId });
    expect(spoofedOrg.error).not.toBeNull();

    const membershipAttempt = await userA
      .from("memberships")
      .insert({ organization_id: orgBId, user_id: userAId, role: "owner" });
    expect(membershipAttempt.error).not.toBeNull();

    const { data: orgCheck } = await admin.from("organizations").select("id").eq("id", orgBId);
    expect(orgCheck).toHaveLength(1);

    const { data: noteCheck } = await admin
      .from("notes")
      .select("title")
      .eq("id", noteBId)
      .single();
    expect(noteCheck?.title).toBe("Tenant B private note");
  });

  it("bootstraps ownership on organization create and limits owner-only writes", async () => {
    const { data: createdOrg, error: createOrgError } = await userA
      .from("organizations")
      .insert({ name: `Shared org ${runId}` })
      .select("id, created_by")
      .single();
    expect(createOrgError).toBeNull();
    expect(createdOrg?.created_by).toBe(userAId);

    if (!createdOrg) {
      return;
    }

    try {
      const { data: creatorMembership, error: membershipError } = await userA
        .from("memberships")
        .select("role")
        .eq("organization_id", createdOrg.id)
        .eq("user_id", userAId)
        .single();
      expect(membershipError).toBeNull();
      expect(creatorMembership?.role).toBe("owner");

      const { error: addMemberError } = await userA.from("memberships").insert({
        organization_id: createdOrg.id,
        user_id: userBId,
        role: "member",
      });
      expect(addMemberError).toBeNull();

      const { error: lastOwnerDemoteError } = await userA
        .from("memberships")
        .update({ role: "member" })
        .eq("organization_id", createdOrg.id)
        .eq("user_id", userAId);
      expect(lastOwnerDemoteError).not.toBeNull();

      const { data: ownerAfterDemote } = await admin
        .from("memberships")
        .select("role")
        .eq("organization_id", createdOrg.id)
        .eq("user_id", userAId)
        .single();
      expect(ownerAfterDemote?.role).toBe("owner");

      const { data: sharedNote, error: sharedNoteError } = await userA
        .from("notes")
        .insert({ organization_id: createdOrg.id, title: "Shared note" })
        .select("id")
        .single();
      expect(sharedNoteError).toBeNull();

      const { data: visibleToB } = await userB
        .from("notes")
        .select("id")
        .eq("id", sharedNote?.id ?? "");
      expect(visibleToB).toHaveLength(1);

      const { data: bEdit } = await userB
        .from("notes")
        .update({ title: "Member cannot edit another author" })
        .eq("id", sharedNote?.id ?? "")
        .select("id");
      expect(bEdit ?? []).toEqual([]);

      const bInvite = await userB
        .from("memberships")
        .insert({ organization_id: createdOrg.id, user_id: userBId, role: "admin" });
      expect(bInvite.error).not.toBeNull();
    } finally {
      await admin.from("organizations").delete().eq("id", createdOrg.id);
    }

    expect(orgAId).not.toBe(orgBId);
    expect(noteAId).not.toBe(noteBId);
  });
});
