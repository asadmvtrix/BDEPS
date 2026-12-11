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
import Button from "./ui/Button";
import ConfirmDialog from "./ui/ConfirmDialog";
import Select from "./ui/Select";

/** Custody actions available to the connected user for one evidence item. */
export default function EvidenceActions({ record, users, fileName, onDone }) {
  const { account, role } = useWallet();
  const tx = useTx();
  const [accessRemark, setAccessRemark] = useState("");
  const [recipient, setRecipient] = useState(null);
  const [transferRemark, setTransferRemark] = useState("");
  const [archiveRemark, setArchiveRemark] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);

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
  const recipientOptions = [
    { value: null, label: "Recipient…" },
    ...recipients.map((u) => ({
      value: u.address,
      label: `${u.name} · ${ROLE_LABELS[u.role]}`,
    })),
  ];

  async function act(label, action) {
    const done = await tx.run(label, action);
    if (done !== undefined) onDone?.();
    return done;
  }

  async function doArchive() {
    await act("Archive evidence", () => archiveEvidence(record.id, archiveRemark));
    setConfirmArchive(false);
  }

  return (
    <div className="card actions">
      <h2>Actions</h2>
      <TxStatus state={tx.state} />

      <div className="action">
        <h3>Access</h3>
        <div className="row">
          <input
            placeholder="Purpose"
            maxLength={LIMITS.remark}
            value={accessRemark}
            onChange={(e) => setAccessRemark(e.target.value)}
          />
          <Button
            busy={tx.busy}
            onClick={() =>
              act("Log access and download", () =>
                openEvidenceFile(record, accessRemark, fileName),
              ).then((ok) => ok !== undefined && setAccessRemark(""))
            }
          >
            Log &amp; download
          </Button>
        </div>
      </div>

      <div className="action">
        <h3>Verify</h3>
        <Link to={`/verify?id=${record.id}`}>Open verify #{record.id.toString()}</Link>
      </div>

      {canTransfer && (
        <div className="action">
          <h3>Transfer</h3>
          <div className="row">
            <Select
              value={recipient}
              onChange={setRecipient}
              options={recipientOptions}
              placeholder="Recipient…"
              aria-label="Transfer recipient"
            />
            <input
              placeholder="Remark"
              maxLength={LIMITS.remark}
              value={transferRemark}
              onChange={(e) => setTransferRemark(e.target.value)}
            />
            <Button
              disabled={!recipient}
              busy={tx.busy}
              onClick={() =>
                act("Transfer custody", () =>
                  transferCustody(record.id, recipient, transferRemark),
                ).then((ok) => {
                  if (ok !== undefined) {
                    setRecipient(null);
                    setTransferRemark("");
                  }
                })
              }
            >
              Transfer
            </Button>
          </div>
        </div>
      )}

      {canBeginAnalysis && (
        <div className="action">
          <h3>Analysis</h3>
          <Button busy={tx.busy} onClick={() => act("Begin analysis", () => beginAnalysis(record.id))}>
            Begin analysis
          </Button>
        </div>
      )}

      {canArchive && (
        <div className="action">
          <h3>Archive</h3>
          <div className="row">
            <input
              placeholder="Remark"
              maxLength={LIMITS.remark}
              value={archiveRemark}
              onChange={(e) => setArchiveRemark(e.target.value)}
            />
            <Button className="secondary" busy={tx.busy} onClick={() => setConfirmArchive(true)}>
              Archive
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title="Archive evidence?"
        description="Custody transfers stop. This cannot be undone here."
        confirmLabel="Archive"
        danger
        busy={tx.busy}
        onConfirm={doArchive}
      />
    </div>
  );
}
