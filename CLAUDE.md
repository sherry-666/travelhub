@AGENTS.md

Read `README.md` first, then `docs/product-plan.md` for the product plan and `docs/design/` for the UI design reference (porcelain blue style).

Data lives only in MongoDB Atlas (database `travelhub`; `MONGODB_URI`). There is no JSON copy in the repo: don't add data files back. Write new or changed records with JOB=upsert on the Railway `gemini-job` service (see README, "Deploy on Railway").
