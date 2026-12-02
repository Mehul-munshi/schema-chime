import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Navbar from './Components/Navbar';
import HomepageDashboard, { ENDPOINTS } from './Components/HomepageDashboard';
import AddEndpointPage from './Components/AddEndpointPage';
import EndpointDetailPage from './Components/EndpointDetailPage';

function App() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEndpoints = ENDPOINTS.filter((ep) =>
    ep.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ep.method.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <BrowserRouter>
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
      <Routes>
        <Route path="/" element={<HomepageDashboard endpoints={filteredEndpoints} />} />
        <Route path="/endpoints/new" element={<AddEndpointPage />} />
        <Route path="/endpoints/:id" element={<EndpointDetailPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
