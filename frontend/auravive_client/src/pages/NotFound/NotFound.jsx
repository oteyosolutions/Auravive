import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
    <div className="max-w-md text-center">
      <p className="text-sm font-semibold text-emerald-600">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-800">Page not found</h1>
      <p className="mt-3 text-slate-600">
        The page you are looking for does not exist or may have moved.
      </p>

      <div className="mt-6 flex justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-700"
        >
          Go to the home page
        </Link>
        <Link
          to="/dashboard"
          className="rounded-xl border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-50"
        >
          My dashboard
        </Link>
      </div>
    </div>
  </div>
);

export default NotFound;