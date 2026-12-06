import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SMARTFIX_ORG_ID = "cmw3bifnf000072d4zd8c7t08";

for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    let val = m[2].trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    process.env[m[1]] = val;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf("--email");
  const email = emailIdx >= 0 ? args[emailIdx + 1]?.trim().toLowerCase() : undefined;
  if (!email) {
    console.error("Usage: npx tsx scripts/link-smartfix-owner.ts --email <registered-user-email>");
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.");
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: usersData, error: listErr } = await admin.auth.admin.listUsers();
  if (listErr) throw listErr;

  const user = usersData.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    console.error(`No Supabase Auth user found with email '${email}'. Register at /register first.`);
    process.exit(1);
  }

  const { error: updateErr } = await admin
    .from("OrganizationMember")
    .update({ userRef: user.id, role: "OWNER" })
    .eq("organizationId", SMARTFIX_ORG_ID)
    .eq("userRef", "demo-owner");

  if (updateErr) throw updateErr;

  console.log(
    JSON.stringify({
      ok: true,
      organizationId: SMARTFIX_ORG_ID,
      linkedUserId: user.id,
      role: "OWNER",
    }),
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
