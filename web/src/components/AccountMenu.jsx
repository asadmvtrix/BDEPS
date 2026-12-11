import { Menu } from "@base-ui/react/menu";
import { useNavigate } from "react-router-dom";
import { shortHex } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";
import Button from "./ui/Button";

/** Account overflow menu in the portal top bar. */
export default function AccountMenu({ account, role, profile, onDisconnect, busy }) {
  const navigate = useNavigate();
  const name = profile?.name ?? (role ? ROLE_LABELS[role] : "Connected");

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(account);
    } catch {
      /* ignore */
    }
  }

  return (
    <Menu.Root>
      <Menu.Trigger className="btn light account-menu-trigger" disabled={busy}>
        <span className="btn-label">
          <span className="account-menu-name">{name}</span>
          <span className="mono account-menu-addr">{shortHex(account, 4)}</span>
        </span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" sideOffset={6} align="end">
          <Menu.Popup className="menu-popup">
            <div className="menu-head">
              <strong>{name}</strong>
              <span className="mono">{account}</span>
              {role && <span className="menu-role">{ROLE_LABELS[role]}</span>}
            </div>
            <Menu.Separator className="menu-sep" />
            <Menu.Item className="menu-item" onClick={copyAddress}>
              Copy address
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={() => navigate("/status")}>
              Status
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={() => navigate("/evidence")}>
              Evidence
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={() => navigate("/cases")}>
              Cases
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={() => navigate("/verify")}>
              Verify
            </Menu.Item>
            {role === "admin" && (
              <Menu.Item className="menu-item" onClick={() => navigate("/users")}>
                Users
              </Menu.Item>
            )}
            <Menu.Separator className="menu-sep" />
            <Menu.Item className="menu-item danger" onClick={onDisconnect}>
              Disconnect
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Tiny helper so Layout can still show Connect as Base UI Button. */
export function ConnectControl({ onConnect, busy }) {
  return (
    <Button className="light" onClick={onConnect} busy={busy}>
      {busy ? "Connecting…" : "Connect"}
    </Button>
  );
}
