const slides = [
  {
    id: 1,
    bg: "bg-gradient-to-r from-[#e8dfd8] via-[#dfd3c9] to-[#cebea9]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <span className="text-sm font-bold text-[#6e5843] tracking-widest uppercase">
            INTERIOR DESIGN
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#3b2d20] leading-tight tracking-tight mt-2">
            COMFORT &<br />
            HARMONY FOR
            <br />
            YOUR SPACE
          </h1>
          <button className="mt-8 bg-[#3b2d20] text-white px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:scale-105 transition-transform shadow-xl cursor-pointer">
            Shop Living Room
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=80&w=400&h=500"
            alt="Living room sofa"
            className="absolute left-10 w-48 h-64 object-cover rounded-3xl shadow-2xl transform -rotate-12 border-4 border-white"
          />
          <img
            src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&q=80&w=400&h=500"
            alt="Wooden side table"
            className="absolute right-10 w-52 h-72 object-cover rounded-3xl shadow-2xl transform rotate-6 border-8 border-white z-10"
          />
        </div>
      </>
    ),
  },
  {
    id: 2,
    bg: "bg-gradient-to-r from-[#2d3748] via-[#4a5568] to-[#1a202c]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <span className="text-sm font-bold text-[#a0aec0] tracking-widest uppercase">
            SMART LIVING
          </span>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white leading-none tracking-tighter mt-2">
            INTELLIGENT
            <br />
            APPLIANCES
          </h1>
          <p className="mt-4 text-xl text-gray-300 font-light">
            Engineered for clean, automated homes.
          </p>
          <button className="mt-8 bg-white text-gray-900 px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-gray-100 transition-colors shadow-lg cursor-pointer">
            Shop Smart Appliances
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Smart home appliance"
            className="w-80 h-80 object-cover rounded-3xl shadow-2xl transform rotate-3"
          />
        </div>
      </>
    ),
  },
  {
    id: 3,
    bg: "bg-gradient-to-r from-[#eed8ce] via-[#e2c1b2] to-[#ce9b84]",
    content: (
      <>
        <div className="z-10 max-w-lg flex flex-col justify-center items-start">
          <span className="text-sm font-bold text-[#8c5740] tracking-widest uppercase">
            KITCHEN ESSENTIALS
          </span>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-[#5c311c] leading-none tracking-tighter mt-2">
            THE HEART OF
            <br />
            YOUR KITCHEN
          </h1>
          <button className="mt-8 bg-[#5c311c] text-white px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-[#442110] transition-colors shadow-xl cursor-pointer">
            Shop Cookware & Blenders
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Espresso maker"
            className="w-80 h-80 object-cover rounded-full shadow-2xl border-8 border-white"
          />
        </div>
      </>
    ),
  },
];

export default slides;
