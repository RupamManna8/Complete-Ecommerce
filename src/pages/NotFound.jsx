import { motion } from "framer-motion";
import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export const NotFound = () => {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 transition-theme">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full text-center"
      >
        <div className="font-mono text-8xl sm:text-9xl font-black tracking-tighter text-brand-orange mb-2">
          404
        </div>

        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mb-3">
          Page Coordinates Not Found
        </h1>

        <p className="text-sm text-brand-muted leading-relaxed mb-8">
          The requested path does not exist, has been archived, or was moved to another section of the catalog.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/" className="w-full sm:w-auto">
            <Button variant="primary" size="lg" className="w-full text-xs font-semibold uppercase tracking-wider font-mono">
              <ArrowLeft size={16} className="mr-2" />
              Return Home
            </Button>
          </Link>
          <Link to="/products" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full text-xs font-semibold uppercase tracking-wider font-mono">
              <Compass size={16} className="mr-2" />
              Browse Catalog
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
