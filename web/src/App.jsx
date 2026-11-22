import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import SystemStatus from "./pages/SystemStatus";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SystemStatus />} />
      </Route>
    </Routes>
  );
}
