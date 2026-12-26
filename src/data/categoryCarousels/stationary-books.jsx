const slides = [
  {
    id: 1,
    bg: "bg-gradient-to-r from-[#f5e6d3] via-[#ebd2b6] to-[#dcbba0]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <span className="text-sm font-bold text-[#8b5e3c] tracking-widest uppercase">
            CREATIVE JOURNALING
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#5c3c21] leading-tight tracking-tight mt-2">
            WRITE IT. PLAN IT.
            <br />
            CREATE YOUR STORY.
          </h1>
          <button className="mt-8 bg-[#5c3c21] text-white px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:scale-105 transition-transform shadow-xl cursor-pointer">
            Shop Notebooks
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&q=80&w=400&h=500"
            alt="Hardcover notebook"
            className="absolute left-10 w-48 h-64 object-cover rounded-3xl shadow-2xl transform -rotate-12 border-4 border-white"
          />
          <img
            src="https://images.unsplash.com/photo-1462642109801-4ac2971a3a51?auto=format&fit=crop&q=80&w=400&h=500"
            alt="Bullet journal setup"
            className="absolute right-10 w-52 h-72 object-cover rounded-3xl shadow-2xl transform rotate-6 border-8 border-white z-10"
          />
        </div>
      </>
    ),
  },
  {
    id: 2,
    bg: "bg-gradient-to-r from-[#7d8a7e] via-[#9bb1a1] to-[#cbd7c9]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <span className="text-sm font-bold text-white tracking-widest uppercase">
            ART SUPPLIES & MARKERS
          </span>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white leading-none tracking-tighter mt-2">
            BOLD COLORS,
            <br />
            SHARP NOTES
          </h1>
          <p className="mt-4 text-xl text-slate-100 font-light">
            Fine pens, permanent markers, and watercolor paint sets.
          </p>
          <button className="mt-8 bg-white text-[#556b2f] px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-slate-50 transition-colors shadow-lg cursor-pointer">
            Shop Pens & Art Kits
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Coloring pencils and highlighters"
            className="w-80 h-80 object-cover rounded-3xl shadow-2xl transform rotate-3"
          />
        </div>
      </>
    ),
  },
  {
    id: 3,
    bg: "bg-gradient-to-r from-[#8b2e2e] via-[#6d1a1a] to-[#2b0c0c]",
    content: (
      <>
        <div className="z-10 max-w-lg flex flex-col justify-center items-start">
          <span className="text-sm font-bold text-red-300 tracking-widest uppercase">
            MUST-READ LITERATURE
          </span>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white leading-none tracking-tighter mt-2">
            COZY READS &<br />
            FICTION BUNDLES
          </h1>
          <button className="mt-8 bg-white text-[#6d1a1a] px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-red-50 transition-colors shadow-xl cursor-pointer">
            Explore Books & Novels
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-between">
          <img
            src="https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Bestselling books collection"
            className="w-80 h-80 object-cover rounded-full shadow-2xl border-8 border-white"
          />
        </div>
      </>
    ),
  },
];

export default slides;
