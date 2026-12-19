
function PlaceholderPage({ title, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

      <h1 className="text-2xl font-bold text-slate-800">
        {title}
      </h1>

      <p className="mt-2 text-slate-500">
        {description}
      </p>

      <div className="mt-8 rounded-xl bg-slate-50 p-6 text-center">
        <p className="font-medium text-slate-700">
          Coming Soon
        </p>

        <p className="mt-2 text-sm text-slate-500">
          This module will be implemented in an upcoming development phase.
        </p>
      </div>

    </div>
  );
}

export default PlaceholderPage;
