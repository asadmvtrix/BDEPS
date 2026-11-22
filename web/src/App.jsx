import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import RequireRole from "./components/RequireRole";
import EvidenceDetail from "./pages/EvidenceDetail";
import EvidenceList from "./pages/EvidenceList";
import Submit from "./pages/Submit";
import SystemStatus from "./pages/SystemStatus";
import Users from "./pages/Users";
import Verify from "./pages/Verify";

const ANY_ROLE = ["admin", "submitter", "verifier"];

const guard = (roles, element) => <RequireRole roles={roles}>{element}</RequireRole>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SystemStatus />} />
        <Route path="evidence" element={guard(ANY_ROLE, <EvidenceList />)} />
        <Route path="evidence/:id" element={guard(ANY_ROLE, <EvidenceDetail />)} />
        <Route path="submit" element={guard(["submitter"], <Submit />)} />
        <Route path="verify" element={guard(ANY_ROLE, <Verify />)} />
        <Route path="users" element={guard(["admin"], <Users />)} />
        <Route path="*" element={<p className="muted">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
