import { Link } from 'react-router-dom';
import { Package, Grid, PlusCircle } from 'lucide-react';
import logo from '../assets/logo.png';

export const Navbar = () => {
  return (
    <nav className="bg-surface/80 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 sm:h-20 items-center">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2">
              <img className="h-8 sm:h-12 w-auto" src={logo} alt="AndesSupplements" />
              <span className="text-lg sm:text-2xl font-bold text-text-main hidden xs:block">Andes<span className="text-primary">Supplements</span></span>
            </Link>
          </div>
          <div className="flex items-center gap-1 sm:gap-6">
            <Link to="/" className="text-text-main hover:text-primary p-2 sm:px-3 sm:py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors">
              <Grid size={20} /> <span className="hidden sm:inline">Catálogo</span>
            </Link>
            <Link to="/combos" className="text-text-main hover:text-primary p-2 sm:px-3 sm:py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors">
              <Package size={20} /> <span className="hidden sm:inline">Combos</span>
            </Link>
            <Link to="/crear-combo" className="bg-primary text-white hover:bg-primary/90 px-3 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20">
              <PlusCircle size={18} /> <span className="hidden xs:inline">Arma tu Combo</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};
