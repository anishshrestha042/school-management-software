import { getDb } from "./index";

async function main() {
  console.log("Initializing PostgreSQL schema and seeding Nepal demo data...");
  await getDb();
  console.log("Done! Demo credentials (password: Demo@123):");
  console.log("  Super Admin : super@shikshahub.np");
  console.log("  School Admin: admin@everest.edu.np");
  console.log("  Principal   : principal@everest.edu.np");
  console.log("  Accountant  : accountant@everest.edu.np");
  console.log("  Teacher     : teacher@everest.edu.np");
  console.log("  Student     : student@everest.edu.np");
  console.log("  Parent      : parent@everest.edu.np");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
