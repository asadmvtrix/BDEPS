import { useState } from "react";
import { Link } from "react-router-dom";
import { useTx } from "../hooks/useTx";
import { useWallet } from "../hooks/useWallet";
import {
  archiveEvidence,
  beginAnalysis,
  openEvidenceFile,
  transferCustody,
} from "../services/evidence";
import { STATUS as Status } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";
import { LIMITS } from "../utils/validation";
import TxStatus from "./TxStatus";

/** Custody actions available to the connected user for one evidence item. */
export default function EvidenceActions({ record, users, fileName, onDone }) {
  const { account, role } = useWallet();
  const tx = useTx();
  const [accessRemark, setAccessRemark] = useState("");
  const [recipient, setRecipient] = useState("");
  const [transferRemark, setTransferRemark] = useState("");
  const [archiveRemark, setArchiveRemark] = useState("");

  const me = account?.toLowerCase();
  const isCustodian = record.custodian.toLowerCase() === me;
  const isAdmin = role === "admin";
  const archived = record.status === Status.Archived;
  const canTransfer = !archived && (isCustodian || isAdmin);
  const canBeginAnalysis =
    role === "verifier" && isCustodian && record.status === Status.Registered;
  const canArchive =
    (isCustodian || isAdmin) &&
    (record.status === Status.Verified || record.status === Status.Flagged);
  const recipients = users.filter(
    (u) => u.active && u.address.toLowerCase() !== record.custodian.toLowerCase(),
  );

  async function act(label, action) {
    const done = await tx.run(label, action);
    if (done !== undefined) onDone?.();
    return done;
  }

  return (
    <div className="card actions">
      <h2>Actions</h2>
      <TxStatus state={tx.state} />

      <div className="action">
        <h3>Access file</h3>
        <p className="muted small">The access is recorded on-chain before the file is released.</p>
        <div className="row">
          <input
            placeholder="Purpose of access (e.g. court preparation)"
            maxLength={LIMITS.remark}
            value={accessRemark}
            onChange={(e) => setAccessRemark(e.target.value)}
          />
          <button
            disabled={tx.busy}
            onClick={() =>
              act("Log access and download", () =>
                openEvidenceFile(record, accessRemark, fileName),
              ).then((ok) => ok !== undefined && setAccessRemark(""))
            }
          >
            Log access &amp; download
          </button>
        </div>
      </div>

      <div className="action">
        <h3>Verify integrity</h3>
        <Link to={`/verify?id=${record.id}`}>
          Open the verification module for #{record.id.toString()}
        </Link>
      </div>

      {canTransfer && (
        <div className="action">
          <h3>Transfer custody</h3>
          {isAdmin && !isCustodian && (
            <p className="muted small">
              You are not the custodian; this transfer is an Administrator reassignment.
            </p>
          )}
          <div className="row">
            <select value={recipient} onChange={(e) => setRecipient(e.target.value)}>
              <option value="">Select recipient…</option>
              {recipients.map((u) => (
                <option key={u.address} value={u.address}>
                  {u.name} · {ROLE_LABELS[u.role]}
                </option>
              ))}
            </select>
            <input
              placeholder="Remark (reason for transfer)"
              maxLength={LIMITS.remark}
              value={transferRemark}
              onChange={(e) => setTransferRemark(e.target.value)}
            />
            <button
              disabled={tx.busy || !recipient}
              onClick={() =>
                act("Transfer custody", () =>
                  transferCustody(record.id, recipient, transferRemark),
                ).then((ok) => {
                  if (ok !== undefined) {
                    setRecipient("");
                    setTransferRemark("");
                  }
                })
              }
            >
              Transfer
            </button>
          </div>
        </div>
      )}

      {canBeginAnalysis && (
        <div className="action">
          <h3>Begin analysis</h3>
          <button
            disabled={tx.busy}
            onClick={() => act("Begin analysis", () => beginAnalysis(record.id))}
          >
            Mark as Under Analysis
          </button>
        </div>
      )}

      {canArchive && (
        <div className="action">
          <h3>Archive</h3>
          <div className="row">
            <input
              placeholder="Remark (e.g. case closed)"
              maxLength={LIMITS.remark}
              value={archiveRemark}
              onChange={(e) => setArchiveRemark(e.target.value)}
            />
            <button
              className="secondary"
              disabled={tx.busy}
              onClick={() =>
                act("Archive evidence", () => archiveEvidence(record.id, archiveRemark))
              }
            >
              Archive
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
