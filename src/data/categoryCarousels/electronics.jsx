const slides = [
  {
    id: 1,
    bg: "bg-gradient-to-r from-[#8bb0c4] via-[#c6d7e0] to-[#9cbccf]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white leading-tight tracking-tight drop-shadow-md">
            CRYSTAL-<span className="italic font-light">clear</span>
            <br />
            SOUNDS
            <br />
            <span className="italic font-light">& immersive</span>
            <br />
            EXPERIENCES
          </h1>
          <button className="mt-8 bg-white text-[#1b1b21] px-8 py-3 rounded-full font-black uppercase tracking-widest text-sm hover:scale-105 transition-transform shadow-xl cursor-pointer">
            Shop Now
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&q=80&w=400&h=400"
            alt="Earbuds"
            className="absolute left-10 top-1/4 w-48 h-48 object-cover rounded-3xl shadow-2xl transform -rotate-12 mix-blend-multiply"
          />
          <img
            src="https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&q=80&w=400&h=400"
            alt="Smartwatch"
            className="absolute right-10 top-1/3 w-56 h-56 object-cover rounded-full shadow-2xl transform rotate-6 border-8 border-white"
          />
        </div>
      </>
    ),
  },
  {
    id: 2,
    bg: "bg-[#5b9bd5]",
    content: (
      <>
        <div className="z-10 max-w-lg">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white leading-none tracking-tighter">
            IMMERSIVE
            <br />
            SOUND
          </h1>
          <p className="mt-2 text-2xl text-white italic font-light">
            Unmatched clarity.
          </p>
          <button className="mt-8 bg-white text-[#1b1b21] px-8 py-3 font-bold uppercase tracking-widest text-sm hover:bg-gray-100 transition-colors shadow-lg cursor-pointer">
            Shop Now
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1624979911496-7e806e25c986?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Black Earbuds"
            className="w-80 h-80 object-cover object-center rounded-3xl mix-blend-multiply"
          />
        </div>
      </>
    ),
  },
  {
    id: 3,
    bg: "bg-gradient-to-r from-[#e6f0f9] to-[#fce4ec]",
    content: (
      <>
        <div className="z-10 max-w-lg flex flex-col justify-center items-start">
          <h2 className="text-2xl font-black text-black tracking-widest uppercase">
            Your go-to for
          </h2>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-black leading-none tracking-tighter mt-1">
            ELECTRONIC
            <br />
            DEVICES
          </h1>
          <button className="mt-8 bg-black text-white px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-gray-800 transition-colors shadow-xl cursor-pointer">
            Shop Now
          </button>
        </div>
        <div className="hidden md:flex relative z-10 w-1/2 h-full items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&q=80&w=500&h=500"
            alt="Electronics setup"
            className="w-full max-w-md object-cover rounded-3xl mix-blend-multiply"
          />
        </div>
      </>
    ),
  },
];

export default slides;
