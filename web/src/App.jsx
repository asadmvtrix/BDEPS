import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Submit from "./pages/Submit";
import SystemStatus from "./pages/SystemStatus";
import Verify from "./pages/Verify";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SystemStatus />} />
        <Route path="submit" element={<Submit />} />
        <Route path="verify" element={<Verify />} />
      </Route>
    </Routes>
  );
}
