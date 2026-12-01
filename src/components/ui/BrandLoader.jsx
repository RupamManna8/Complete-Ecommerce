import { motion } from 'framer-motion';

export const BrandLoader = ({ size = "md", message = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-6">
      <div className="flex items-center gap-2">
        <span className="font-heading text-xl font-black tracking-tight text-brand-text dark:text-brand-bg">
          URBAN<span className="text-brand-orange">VOLT</span>
        </span>
      </div>

      <div className="w-20 h-0.5 bg-brand-border dark:bg-brand-dark-border overflow-hidden rounded-full relative">
        <motion.div
          className="h-full bg-brand-orange rounded-full"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          style={{ width: '50%' }}
        />
      </div>

      {message && (
        <span className="font-mono text-[11px] uppercase tracking-wider text-brand-muted">
          {message}
        </span>
      )}
    </div>
  );
};

export const AppLoader = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg dark:bg-brand-dark transition-theme">
      <div className="flex flex-col items-center gap-4">
        {/* Minimalist UrbanVolt Wordmark with Pulsing Accent */}
        <div className="flex items-center gap-2">
          <span className="font-heading text-2xl font-black tracking-tight text-brand-text dark:text-brand-bg">
            URBAN<span className="text-brand-orange">VOLT</span>
          </span>
        </div>

        {/* Minimalist loading bar */}
        <div className="w-24 h-0.5 bg-brand-border dark:bg-brand-dark-border overflow-hidden rounded-full relative">
          <motion.div
            className="h-full bg-brand-orange rounded-full"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
            style={{ width: '50%' }}
          />
        </div>

        <span className="font-mono text-xs uppercase tracking-widest text-brand-muted dark:text-brand-dark-muted">
          Initialising Storefront
        </span>
      </div>
    </div>
  );
};

export default BrandLoader;
