import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Navbar from './Components/Navbar';
import HomepageDashboard from './Components/HomepageDashboard';
import AddEndpointPage from './Components/AddEndpointPage';
import EndpointDetailPage from './Components/EndpointDetailPage';

function App() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <BrowserRouter>
      <div className="min-h-screen w-full bg-[#F8FAFC] dark:bg-[#090D16]">
        <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
        <Routes>
          <Route path="/" element={<HomepageDashboard searchQuery={searchQuery} />} />
          <Route path="/endpoints/new" element={<AddEndpointPage />} />
          <Route path="/endpoints/:id" element={<EndpointDetailPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
