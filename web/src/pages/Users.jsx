import { useState } from "react";
import PageHeader from "../components/PageHeader";
import TxStatus from "../components/TxStatus";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Select from "../components/ui/Select";
import { useAsync } from "../hooks/useAsync";
import { useTx } from "../hooks/useTx";
import { useWallet } from "../hooks/useWallet";
import { changeUserRole, deactivateUser, listUsers, registerUser } from "../services/users";
import { formatTime, shortHex } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";
import { LIMITS } from "../utils/validation";

const ROLES = Object.keys(ROLE_LABELS);
const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

export default function Users() {
  const { account, refreshRole } = useWallet();
  const { data: users, error, loading, reload } = useAsync(listUsers, []);
  const tx = useTx();
  const [form, setForm] = useState({ address: "", name: "", role: "submitter" });
  const [pendingDeactivate, setPendingDeactivate] = useState(null);

  async function act(label, action) {
    const ok = await tx.run(label, action);
    if (ok !== undefined) {
      await reload();
      await refreshRole();
    }
    return ok;
  }

  async function onRegister(e) {
    e.preventDefault();
    const done = await act("Register user", () => registerUser(form.address, form.name, form.role));
    if (done !== undefined) setForm({ address: "", name: "", role: "submitter" });
  }

  async function confirmDeactivate() {
    if (!pendingDeactivate) return;
    await act(`Deactivate ${pendingDeactivate.name}`, () =>
      deactivateUser(pendingDeactivate.address),
    );
    setPendingDeactivate(null);
  }

  return (
    <section className="portal-panel">
      <PageHeader title="Users" />

      <form className="card form" onSubmit={onRegister}>
        <h2>Register</h2>
        <div className="grid3">
          <label>
            Wallet address
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="0x…"
            />
          </label>
          <label>
            Display name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={LIMITS.name}
            />
          </label>
          <label>
            Role
            <Select
              value={form.role}
              onChange={(role) => setForm({ ...form, role })}
              options={ROLE_OPTIONS}
              aria-label="Role"
            />
          </label>
        </div>
        <div>
          <Button type="submit" busy={tx.busy}>
            Register
          </Button>
        </div>
      </form>

      <TxStatus state={tx.state} />
      {error && <div className="banner fail">{error}</div>}

      <div className="card">
        <h2>Directory</h2>
        {loading && !users ? (
          <p className="muted">Loading…</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Since</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((u) => (
                <tr key={u.address} className={u.active ? undefined : "inactive"}>
                  <td>
                    {u.name}
                    {u.address.toLowerCase() === account?.toLowerCase() && (
                      <span className="tag">you</span>
                    )}
                  </td>
                  <td className="mono" title={u.address}>
                    {shortHex(u.address, 4)}
                  </td>
                  <td>
                    {u.active ? (
                      <Select
                        value={u.role}
                        disabled={tx.busy}
                        onChange={(role) =>
                          act(`Change role of ${u.name}`, () => changeUserRole(u.address, role))
                        }
                        options={ROLE_OPTIONS}
                        aria-label={`Role for ${u.name}`}
                      />
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>{u.active ? "Active" : "Deactivated"}</td>
                  <td>{formatTime(u.registeredAt)}</td>
                  <td>
                    {u.active && (
                      <Button
                        className="danger small"
                        busy={tx.busy}
                        onClick={() => setPendingDeactivate(u)}
                      >
                        Deactivate
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeactivate)}
        onOpenChange={(open) => !open && setPendingDeactivate(null)}
        title="Deactivate?"
        description={
          pendingDeactivate ? `${pendingDeactivate.name} loses their role. History stays on-chain.` : ""
        }
        confirmLabel="Deactivate"
        danger
        busy={tx.busy}
        onConfirm={confirmDeactivate}
      />
    </section>
  );
}
