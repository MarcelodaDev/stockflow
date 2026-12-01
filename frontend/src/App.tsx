import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Catalog } from './pages/Catalog';
import { ProductDetail } from './pages/ProductDetail';
import { Combos } from './pages/Combos';
import { CustomCombo } from './pages/CustomCombo';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-bg-main">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Catalog />} />
            <Route path="/producto/:id" element={<ProductDetail />} />
            <Route path="/combos" element={<Combos />} />
            <Route path="/crear-combo" element={<CustomCombo />} />
          </Routes>
        </main>
        <footer className="bg-surface border-t border-gray-200 py-12 mt-20">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <p className="text-secondary">© 2026 AndesSupplements. Todos los derechos reservados.</p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
