import { BrowserRouter, Route, Routes } from "react-router-dom";
import RandomStudentPage from "./components/RandomStudentPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RandomStudentPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
