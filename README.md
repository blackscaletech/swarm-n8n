# Swarm for n8n

Use the [verified Swarm node](https://n8n.io/integrations/swarm/) to search your
[Swarm](https://swarm.services) Spaces, save reports and update Tasks from n8n
workflows and AI agents.

## Installation

On n8n Cloud or a supported self-hosted instance, install Swarm from the **Nodes** panel:

1. Open a workflow and click **+** to open **Nodes**.
2. Search for **Swarm** and select the verified node under **More from the community**.
3. Choose **Install** if needed. Anyone on the instance can then add Swarm to a workflow.

If you don't see Swarm or can't install it, ask an instance owner or admin to
[enable verified community nodes and install Swarm](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes/).

**Self-hosted fallback:** In **Instance settings > Community nodes**, choose
**Install** and enter the npm package name
[`@blackscaletech/n8n-nodes-swarm`](https://www.npmjs.com/package/@blackscaletech/n8n-nodes-swarm).
You don't need npm on n8n Cloud.

## Actions

| Resource        | Available actions                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| Space           | List, get, search, build a context pack, get the decision graph, work contract and action intelligence |
| Memory          | Ask saved memory, list answers, get an answer with its evidence                                        |
| Artifact        | List, get metadata, content and sources, create a sourced output                                       |
| Task            | Get selected Tasks, get, create, update with a version precondition                                    |
| Run             | List, get status and results, get authorized context                                                   |
| Conversation    | Get the Space thread, list entries, post a message or reply                                            |
| Evaluation      | List, get, record feedback using a simple score or a Run scoring contract                              |
| Task Dependency | List for one predecessor, get, create a dependency                                                     |

The same node is available as an AI agent tool. Choose one action and bind the
Space and other security-sensitive identifiers before letting a model supply
the question or content. Use separate read-only tools and write-enabled tools.

## Credentials

1. Open [Swarm Connect](https://app.swarm.services/connect?intent=universal).
   Give the connection a name and choose **Configure manually**.
2. Use **Add access** to select only the Spaces your workflow needs. Choose
   **Get connection details**, then **API example and details** to find the access token.
3. In n8n, add a **Swarm API** credential and paste the access token into **Access Token**.
4. Test the credential, then run **Space > List** to check which Spaces are available.
   Neither step changes data.
5. For retrieval, grant **Read** and leave **Allow Writes** off. To create or
   update records, grant **Read and work** in the target Space and enable
   **Allow Writes** in the credential.

Use only the Universal Connection access token, not the full connection details
or an MCP OAuth token. This node does not renew tokens automatically. If you
replace a token in Swarm, update the credential in n8n and test it again.

Swarm enforces the token's current permissions on every request. The write switch
can restrict a token further; it cannot grant permission. Revoke the connection
in Swarm to remove access. Never put tokens in node parameters, expressions,
workflow exports, screenshots or shared execution logs.

n8n encrypts credentials using its configured encryption key. Protect that key
and access to the n8n instance. Stored workflow outputs may contain private
Space content: restrict execution history, sharing and retention appropriately.

## Example Workflows

- Import [`prepare-brief.json`](https://github.com/blackscaletech/swarm-n8n/blob/main/examples/prepare-brief.json), select a credential
  and a Space, then set the support question. The context pack returns bounded
  evidence for the next step in your workflow.
- Import [`save-report.json`](https://github.com/blackscaletech/swarm-n8n/blob/main/examples/save-report.json), select a write-enabled
  credential, and supply a Space ID, report and unique business event ID. It
  saves the report as an Artifact and posts a short conversation update.

Use n8n's Schedule Trigger for periodic workflows and its own webhook nodes for
incoming events. This action node does not register a Swarm listener, maintain
a background session, claim Runs or act as a Run executor.

## Controls And Limits

- Requests go only to `https://api.swarm.services`. The node verifies TLS
  certificates and does not follow redirects. There is no custom host, URL or
  arbitrary HTTP operation.
- New nodes use version 2. Lists offer **Return All** or a total **Limit**,
  default 50. Cursors are followed internally, one request at a time, in pages
  of at most 100 records. Results are individual n8n items. Return All fails
  explicitly beyond 1000 pages, 64 MiB or five minutes, rather than silently
  truncating. Use a Limit or narrower filters for larger workloads. Saved
  version 1 workflows keep their original cursor and page-output behavior.
- Each incoming n8n item makes one request or a sequential pagination loop.
  Native n8n may retry a `401` authentication failure once; no application
  retry loop is added. n8n can execute different input items concurrently;
  use Loop Over Items and Wait for large batches. This node does not add its own
  scheduler or global concurrency limit. Respect Swarm's rate-limit responses.
- **Response Fields** defaults to **Raw**. Choose **Simplified** for up to ten
  useful top-level fields, or **Selected Fields** and list up to 32 field names.
  Record IDs, trust notices and page cursors are retained. This filters the
  existing response locally; it does not fetch extra data or reduce server access.
  Bind this choice before using the node as an AI agent tool.
- **Get Selected Tasks** requires a Space and up to 40 known Task IDs. Search
  first if you need to discover Tasks. Dependency lists require one predecessor
  and support the same Return All and total Limit controls as other lists.
- Requests time out after 30 seconds and responses are capped at 8 MiB. Artifact
  creation supports text, Markdown and JSON up to 256 KiB. Use the API or SDK
  directly for larger payloads and binary streaming.
- Writes require a stable **Request Key**, 8 to 128 characters. Use a business
  identifier such as `support-case:123:summary:v1`. Retry the same action with
  the same key. Change the key when the input or intended action changes. An n8n
  execution ID changes on replay, so it is not a reliable business deduplication key.
- Task updates require the current Task's `updated_at`. A concurrent edit
  returns `409`; read the latest Task before deciding whether to retry.
  Task titles allow 160 UTF-8 bytes and descriptions 4,000.
- **Ask Saved Memory** saves an answer from visible evidence. Learning suggestions
  are off by default. Choose a supported Output Shape when needed. Context packs
  require a Query or Objective in Additional Fields. **Create Evaluation** may activate an existing authorized
  follow-up policy in the Space; review those policies before using it in a loop.
  Select a Run ID or Artifact ID and supply Outcome and Score, or the Run's
  scoring contract hash and dimension scores, in Additional Fields.

This node does not administer users, Spaces, billing, credentials or permissions.
It does not configure schedulers, approve human gates, delete records or directly
launch paid hosted work. Connected MCP clients, SDKs and other plugins keep
using their existing interfaces and permissions.

## Errors

`401`: reconnect or replace an expired/revoked token. `403`: check selected Spaces
and capabilities; the node never broadens them. `409`: reconcile the current
record or idempotency conflict. `429`: slow the workflow down and respect the
server's retry guidance. Network timeouts have an uncertain write outcome: retry
with the original Request Key. Do not put automatic retries around changed inputs.

## Development

Use the Node.js version in `.node-version` (24.22.1) and npm 11.19.1 for development.
n8n 2.48.5 or later is required for this release. Qualification uses the pinned
n8n 2.50.18 host and its matching `n8n-workflow` 2.50.14 peer, including HTTP
response-byte limits. Keep self-hosted n8n security updates current.

```sh
npm ci --ignore-scripts
npm run review:dependencies
npm run verify
npm run scan
```

For native n8n execution and AI tool acceptance with an isolated, synthetic HTTPS
peer, use macOS, Linux or WSL with Docker and OpenSSL, then run
`npm run test:integration`. This uses a digest-pinned n8n image, a private Docker
network and no production credentials. Temporary credentials, TLS keys, database
and containers are removed; ignored receipts, logs and the exact tarball remain
under `.local/`.
On success, the native acceptance command also copies the exact tested tarball
and its SHA-256 file to the repository root for release. The publishing workflow
uses these files without repacking and verifies the checksum before publishing.

`npm run dev` uses the official node development tool in external-host mode.
It compiles on change and links this package under `.local/dev/.n8n/custom`.
Start your separately installed, patched n8n host with `N8N_DEV_RELOAD=true` and
`N8N_USER_FOLDER` set to this repository's absolute `.local/dev` path. This avoids
an implicit download of an unpinned host or changes to your usual n8n data.

The scanner checks local source and the packed files using n8n's official rules.
Registry provenance and public source verification require publication and are
not established by this local scan. The dependency review retains the full raw
audit and permits only the explicitly reviewed upstream findings until its
expiry. New advisories or changed reviewed versions, paths or severities block
release. `npm run audit:dependencies` remains available and exits nonzero for
the current findings; a passing exposure review is not a clean audit.
Development tools are not included in the npm tarball. The package has no bundled
external runtime dependencies and uses the host's `n8n-workflow` peer API.
Manage host security updates separately.
The native acceptance test verifies the real n8n installer adds no dependency
modules and checks the AI-tool validators. See the
[dependency exposure review](https://github.com/blackscaletech/swarm-n8n/blob/main/docs/dependency-exposure.md) for the distinction
between tooling findings and host concerns. Official n8n checks and provenance
requirements are unchanged.

See [Swarm's guide](https://swarm.services/guide) and
[API reference](https://swarm.services/guide/api). Release preparation is in
[`docs/releasing.md`](https://github.com/blackscaletech/swarm-n8n/blob/main/docs/releasing.md).

## License

MIT. This license covers this integration, not the Swarm service.
