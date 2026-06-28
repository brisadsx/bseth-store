"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <main style={{ fontFamily: "var(--font-helvetica), sans-serif" }}>


      <section className="flex flex-col md:flex-row h-screen w-full">
        
    
        <div className="w-full md:w-1/2 h-1/2 md:h-full bg-[#BD7A50] relative flex items-center justify-center overflow-hidden">
           
            <Image src="/images/fotoprinc.jpeg" alt="bolso bseth" fill className="object-cover" /> 
          <span className="text-[#F6EEE9] tracking-tighter leading-none text-sm z-10">
          
          </span>
        </div>

        <div className="w-full md:w-1/2 h-1/2 md:h-full bg-[#F6EEE9] relative flex flex-col items-center justify-center p-8">

    
          <div className="absolute top-6 md:top-10 w-full md:h-[200px] px-6 md:px-12 flex items-center justify-between z-50 pointer-events-none">
            <Link 
              href="#about" 
              className="text-[#421A1E] text-sm md:text-[19px] tracking-tighter leading-none pointer-events-auto underline decoration-transparent hover:text-[#BD7A50] hover:decoration-[#BD7A50] underline-offset-4 transition-colors duration-300"
            >
              (sobre bseth)
            </Link>
            
            <Link 
              href="/shop" 
              className="text-[#421A1E] text-sm md:text-[19px] tracking-tighter leading-none pointer-events-auto underline decoration-transparent hover:text-[#BD7A50] hover:decoration-[#BD7A50] underline-offset-4 transition-colors duration-300"
            >
              (shop)
            </Link>
          </div>

          <Link 
            href="/" 
            className="absolute left-1/2 -translate-x-1/2 top-0 -translate-y-1/2 md:top-8 md:translate-y-0 w-[380px] h-[150px] md:w-[600px] md:h-[200px] flex items-center justify-center z-40"
          >
            <Image 
              src="/images/bsethlogo2.png" 
              alt="Bseth Logo" 
              fill 
              className="object-contain"
              priority
            />
          </Link>

       
          <div className="relative w-full max-w-[380px] md:max-w-[700px] aspect-square mt-4 md:mt-8 mx-auto">    
             <div className="absolute inset-0 m-auto w-[320px] h-[320px] md:w-[560px] md:h-[560px] z-10">
                <Image 
                  src="/images/accprincipal.png" 
                  alt="bolso principal bseth" 
                  fill 
                  className="object-contain drop-shadow-2xl hover:scale-[1.02] transition-transform duration-500" 
                />
             </div>
             
             <div className="absolute top-[19%] left-[2%] md:top-[22%] md:left-[10%] w-[160px] h-[160px] md:w-[280px] md:h-[280px] z-0">
                <Image 
                  src="/images/acc1.png" 
                  alt="accesorio bseth" 
                  fill 
                  className="object-contain drop-shadow-md hover:-rotate-3 transition-transform duration-500" 
                />
             </div>
             
             <div className="absolute bottom-[2%] left-[8%] md:bottom-[8%] md:left-[10%] w-[180px] h-[140px] md:w-[320px] md:h-[220px] z-20">
                <Image 
                  src="/images/acc3.png" 
                  alt="complemento bseth" 
                  fill 
                  className="object-contain drop-shadow-xl hover:rotate-2 transition-transform duration-500" 
                />
             </div>
          
             <div className="absolute top-[25%] right-[6%] md:top-[30%] md:right-[15%] w-[140px] h-[200px] md:w-[220px] md:h-[300px] z-0 rotate-12 hover:rotate-[15deg] transition-transform duration-500">
                <Image 
                  src="/images/acc2.png" 
                  alt="detalle bseth" 
                  fill 
                  className="object-contain drop-shadow-lg hover:scale-105 transition-transform duration-500" 
                />
             </div>
          </div>

        </div>
      </section>

      <section id="about" className="h-screen w-full relative flex items-center justify-center overflow-hidden bg-[#FDE977]">
        
        <div className="absolute text-[#FFFDFB] w-[120vw] h-[120vw] md:w-[60vw] md:h-[60vw] opacity-80 animate-[spin_60s_linear_infinite]">
          <svg viewBox="0 0 100 100" fill="currentColor" className="w-full h-full">
            <circle cx="50" cy="20" r="18" />
            <circle cx="80" cy="40" r="18" />
            <circle cx="68" cy="75" r="18" />
            <circle cx="32" cy="75" r="18" />
            <circle cx="20" cy="40" r="18" />
            <circle cx="50" cy="50" r="24" />
          </svg>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative z-10 text-center max-w-md px-6"
        >
          <p className="text-[#421A1E] text-2xl md:text-4xl font-medium tracking-tighter leading-tight italic">
          </p>
        </motion.div>
      </section>

      <section className="min-h-screen w-full bg-[#FFFDFB] flex flex-col justify-center px-4 md:px-12 lg:px-20 py-20">
        

      </section>
    </main>
  );
}