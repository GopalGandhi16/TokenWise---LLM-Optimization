import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-navy">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default MainLayout;
