import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import RequireRole from "./components/RequireRole";
import Cases from "./pages/Cases";
import EvidenceDetail from "./pages/EvidenceDetail";
import EvidenceList from "./pages/EvidenceList";
import Home from "./pages/Home";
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
        <Route index element={<Home />} />
        <Route path="status" element={<SystemStatus />} />
        <Route path="evidence" element={guard(ANY_ROLE, <EvidenceList />)} />
        <Route path="evidence/:id" element={guard(ANY_ROLE, <EvidenceDetail />)} />
        <Route path="cases" element={guard(ANY_ROLE, <Cases />)} />
        <Route path="submit" element={guard(["submitter"], <Submit />)} />
        <Route path="verify" element={guard(ANY_ROLE, <Verify />)} />
        <Route path="users" element={guard(["admin"], <Users />)} />
        <Route
          path="*"
          element={
            <div className="portal-welcome">
              <h1>Not found</h1>
              <p>Use the sidebar.</p>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
