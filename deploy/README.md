# Deploying Questionify to an Oracle Cloud free VM

Everything runs on one free Oracle VM, inside Docker:

```
browser ──https──> Caddy ──/api/*──> api ──┐
                     └─────other───> frontend
                                            ├── MongoDB Atlas (free M0): data + job queue
          worker-agents, worker-coding ─────┤── Oracle Object Storage: generated files, backups
                                            └── Gemini, Serper, OnlineCompiler.io
```

Caddy gets the HTTPS certificate by itself. GitHub Actions deploys when you press a button.
Your laptop keeps using LocalStack as before (`infrastructure/docker-compose.yml`, `npm run dev`); nothing here changes local development.

Cost: $0, as long as you stay inside the Always Free limits (one Ampere VM up to 4 CPUs / 24 GB, 200 GB disk, 20 GB object storage).

---

## What you need to collect

Write these down as you go. They end up in two places: the `PROD_ENV` secret (a filled-in copy of [`.env.example`](.env.example)) and a few GitHub secrets.

| What | Where it comes from | Goes into |
|---|---|---|
| VM public IP | Oracle, step 2 | `VM_HOST` secret, DuckDNS, Atlas |
| Domain | DuckDNS, step 4 | `DOMAIN`, `FRONTEND_URL`, `APP_URL` variable |
| MongoDB connection string | Atlas, step 5 | `MONGODB_URI` |
| JWT secret | `openssl rand -base64 48` on your Mac | `JWT_SECRET` |
| Bucket name, namespace, region, access key, secret key | Oracle, step 6 | `S3_*`, `AWS_*` |
| Gemini API key | Google AI Studio, step 7 | `GEMINI_API_KEY` |
| Serper API key | serper.dev, step 7 | `SERPER_API_KEY` |
| Code runner key | onlinecompiler.io, step 7 | `ONLINECOMPILER_API_KEY` |
| 2 ping URLs (optional) | Healthchecks.io, step 9 | `HEALTHCHECK_URL_AGENTS`, `HEALTHCHECK_URL_CODING` |
| Loki URL, user, token (optional) | Grafana Cloud, step 9 | `LOKI_*` |
| SSH deploy key + host fingerprint | your Mac, step 8 | `VM_SSH_KEY`, `VM_KNOWN_HOSTS` secrets |

---

## 1. Oracle Cloud account

1. Sign up at <https://signup.cloud.oracle.com>. A card is needed to verify you; Always Free resources are not charged.
2. **Home region**: you cannot change it later, and free VMs only exist there. Pick one close to your users (for India: Mumbai or Hyderabad).
3. Stay on the Free Tier. Do not "upgrade to Pay As You Go" unless you are ready to watch costs.

## 2. Create the VM

First make the network, because a network created inside the instance form often cannot get a public IP:
☰ → Networking → Virtual cloud networks → **Start VCN Wizard** → **Create VCN with Internet Connectivity**, name `questionify-vcn`, keep the defaults, Create.

Then ☰ → Compute → Instances → **Create instance**.

- **Image**: Canonical Ubuntu 24.04 (the plain one, not "Minimal").
- **Shape**, one of the two free ones:
  - Ampere → `VM.Standard.A1.Flex`, 1–2 OCPUs, 6–12 GB (free up to 4 / 24). The better machine, but often "Out of capacity": keep retrying.
  - Specialty and previous generation → `VM.Standard.E2.1.Micro` (1 GB, AMD). Usually available; enough for this app because GitHub builds the images and the setup script adds swap.

  Never pick another AMD or Intel shape (E3, E4, E5...): those are paid, and on a trial account they are deleted when the trial ends.
- **Networking**: select the existing `questionify-vcn` and its **public** subnet, and turn "Automatically assign public IPv4 address" on.
- **SSH key**: on your Mac run
  ```bash
  ssh-keygen -t ed25519 -f ~/.ssh/questionify_vm -C questionify-vm
  ```
  and upload `~/.ssh/questionify_vm.pub`.

When it is running, copy its **Public IP address**.

Oracle may take back an Always Free VM that stays almost idle for 7 days. Nothing is lost if that happens, because the data lives in Atlas and the bucket: create a new VM, repeat steps 2–3, update `VM_HOST`, `VM_KNOWN_HOSTS`, DuckDNS and the Atlas IP, and run Deploy.

## 3. Open the web ports and prepare the VM

1. Instance page → the subnet link → **Security Lists** → Default Security List → **Add Ingress Rules**, three rules with source `0.0.0.0/0`:
   TCP port 80, TCP port 443, UDP port 443.
2. Log in and run the setup script (installs Docker, opens the VM's own firewall, adds swap, clones the repo into `~/questionify`):
   ```bash
   ssh -i ~/.ssh/questionify_vm ubuntu@<VM IP>
   curl -fsSL https://raw.githubusercontent.com/sayantan007pal/Questionify.ai/main/deploy/setup-vm.sh | bash
   exit
   ```

## 4. Domain (free, DuckDNS)

DuckDNS gives you a free name like `questionify.duckdns.org`. There is no paid plan.

1. Go to <https://www.duckdns.org> and sign in with GitHub, Google, Reddit or another listed account. There is no separate sign-up.
   The page then shows your **token**. Keep it private: anyone who has it can point your names anywhere.
2. Type a name in the **sub domain** box (e.g. `questionify`) and click **add domain**. If it is taken, try a variation such as `questionify-ai`.
3. Paste the VM IP into **current ip** next to your name and click **update ip**.
4. Check it from your Mac (it should print the VM IP; a new name can take a minute):
   ```bash
   dig +short questionify.duckdns.org
   ```

The VM keeps its IP when it reboots. It only changes if you delete and recreate the VM; then update it here again.
HTTPS needs nothing more: Caddy in this stack gets a free Let's Encrypt certificate for the name by itself, as long as ports 80 and 443 are open (step 3).

Already own a domain? Point an `A` record at the VM IP instead.

## 5. Database (MongoDB Atlas M0)

1. <https://cloud.mongodb.com> → create a **free M0** cluster, in a region close to your Oracle region.
2. Database Access → add a user with a generated password.
3. Network Access → add the **VM IP** (only that IP).
4. Connect → Drivers → copy the `mongodb+srv://...` string, put in the password, and add the database name before `?`:
   `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/questionify?retryWrites=true&w=majority`

## 6. File storage (Oracle Object Storage)

1. ☰ → Storage → Buckets → **Create bucket** in the root compartment, name `questionify-files`, Standard tier, private.
2. On the bucket page, note the **Namespace** (a short random word).
3. Your region identifier: top bar of the console, e.g. `ap-mumbai-1`.
4. Profile icon (top right) → My profile → **Customer secret keys** → Generate. Copy the secret now (it is shown once); the access key is in the list.
5. Your endpoint is `https://<namespace>.compat.objectstorage.<region>.oraclecloud.com`.
6. Delete old backups automatically:
   - ☰ → Identity → Policies → Create policy in the root compartment with
     `Allow service objectstorage-<region> to manage object-family in tenancy`
   - Bucket → Lifecycle Policy Rules → Create rule: action Delete, 30 days, object name filter prefix `backups/`.

## 7. AI, search and code runner keys

- **Gemini**: <https://aistudio.google.com/apikey> → Create API key. Keep it in a project without billing to stay on the free tier.
  Set `GEMINI_MODEL` to a current Flash model listed in AI Studio. If it fails, is overloaded or has used up a free limit, OpenRouter answers instead, and if that fails too, `GEMINI_FALLBACK_MODEL`.
- **OpenRouter** (optional): <https://openrouter.ai/keys> → create a key and save it as the secret `OPENROUTER_API_KEY` of the `production` environment (step 8), or put it in `PROD_ENV`. Free models allow 50 requests a day, and no card is needed.
- **Serper**: <https://serper.dev> → sign up → API key (free credits).
- **OnlineCompiler.io** (runs the solutions of coding questions): <https://onlinecompiler.io> → sign in with Google → API keys → create a key of type **API**. The free plan needs no card.

## 8. GitHub: secrets and the approval gate

1. Make a separate key just for deploys, so you can revoke it without losing your own access:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/questionify_deploy -N "" -C github-deploy
   ssh-copy-id -i ~/.ssh/questionify_deploy.pub -o IdentityFile=~/.ssh/questionify_vm ubuntu@<VM IP>
   ssh-keyscan -t ed25519 <VM IP>      # output = VM_KNOWN_HOSTS
   ```
2. Fill in a copy of [`.env.example`](.env.example) on your Mac (never commit it).
3. Repo → Settings → **Environments** → New environment `production`:
   - Required reviewers: add yourself. Every deploy then waits for your click.
   - Environment secret `PROD_ENV`: paste the whole filled-in file.
4. Repo → Settings → Secrets and variables → Actions:
   - Secrets: `VM_HOST` (VM IP), `VM_USER` (`ubuntu`), `VM_SSH_KEY` (contents of `~/.ssh/questionify_deploy`, the file without `.pub`), `VM_KNOWN_HOSTS` (the `ssh-keyscan` line).
   - Variables: `APP_URL` = `https://<your domain>`, and `IMAGE_PLATFORM` = `linux/arm64` only if the VM is Ampere (A1).

## 9. Monitoring (optional, all free)

- **UptimeRobot**: HTTP monitor on `https://<domain>/api/health` every 5 minutes. Emails you when the site is down.
- **Healthchecks.io**: two checks (`agents`, `coding`), period 5 minutes, grace 10 minutes. Put their ping URLs in `HEALTHCHECK_URL_AGENTS` / `HEALTHCHECK_URL_CODING`. You get an email when a worker stops.
- **Grafana Cloud logs**: create a free stack → Connections → Loki → copy the push URL and user number, and create an access policy token with `logs:write`. Fill `LOKI_URL`, `LOKI_USERNAME`, `LOKI_PASSWORD` and uncomment `COMPOSE_PROFILES=logs`.
  - Search: `{app="questionify", service="worker-agents"} | json | requestId="<id>"`
  - Alerts (Alerting → Alert rules): `sum(count_over_time({app="questionify"} |= "STUCK_REQUEST" [10m])) > 0`, and the same with `DEAD_MESSAGES`.

---

## Deploy

Actions → **Deploy** → Run workflow → ref `main` → approve it.

The workflow checks that CI passed on that commit, builds both Docker images on GitHub and stores them in GitHub's registry (ghcr.io), then waits for your approval. After that it writes `PROD_ENV` to the VM, downloads the images there, restarts the containers, and waits until the API is healthy. The first build takes about 10 minutes; later ones are faster. The VM never builds anything, so it needs little memory.

On an Ampere (A1) VM, add the repository variable `IMAGE_PLATFORM` = `linux/arm64` so the images are built for ARM. Leave it unset for the AMD E2.1.Micro.

**Roll back**: run Deploy again with an older commit SHA or tag. The log of each deploy prints the commit that was running before.

**Change a setting**: edit the `PROD_ENV` secret and run Deploy again.

## Backups

The **Backup database** workflow runs every night at 02:00 IST (and on demand from the Actions tab). It runs [`backup.sh`](backup.sh) on the VM, which uploads `backups/mongodb-<time>.archive.gz` to the bucket.
GitHub pauses scheduled workflows in a repo with no activity for 60 days; it emails you before that happens.

Restore (from the VM, after downloading the archive from the bucket):
```bash
docker run --rm -i mongo:7 mongorestore --uri="<MONGODB_URI>" --archive --gzip --drop < mongodb-<time>.archive.gz
```

## Day-to-day on the VM

```bash
cd ~/questionify
docker compose -f deploy/docker-compose.prod.yml ps
docker compose -f deploy/docker-compose.prod.yml logs -f --tail 100 worker-agents
docker compose -f deploy/docker-compose.prod.yml restart worker-coding
```

## Frontend on Vercel instead (optional)

1. Import the repo in Vercel, root directory `frontend`, environment variable `NEXT_PUBLIC_API_URL=https://<domain>/api`.
2. Set `FRONTEND_URL` in `PROD_ENV` to the Vercel URL and deploy again (the API accepts browser calls from that one address).
3. The VM keeps serving the API. Removing the `frontend` service from the compose file frees about 100 MB of memory on the VM.

## Moving to another cloud later

- Any Linux VM with Docker runs this same stack: run `setup-vm.sh` (the firewall part is Oracle-specific and harmless elsewhere), point the domain at the new IP, update `VM_HOST`/`VM_KNOWN_HOSTS`, deploy.
- Storage speaks the S3 API: set `S3_ENDPOINT` to the new provider (Cloudflare R2, Google Cloud Storage interop, MinIO...), or remove it for AWS S3.
- The queue is in MongoDB. On AWS you can switch to SQS: set `QUEUE_PROVIDER=sqs` and real queue URLs in [`app.env`](app.env).
