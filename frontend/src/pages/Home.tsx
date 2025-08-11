import './Home.css'
import { useRef, useEffect } from 'react'
import RetroButton from '../components/RetroButton.tsx';
import idx_0 from '../assets/img/background.png'
import idx_1 from '../assets/img/sunlight-rays.png'
import idx_2 from '../assets/img/idx_1.png'
import idx_3 from '../assets/img/idx_2.png'
import idx_4 from '../assets/img/idx_3.png'
import idx_5 from '../assets/img/idx_4.png'
import idx_6 from '../assets/img/idx_5.png'
import idx_7 from '../assets/img/idx_6.png'
import idx_8 from '../assets/img/clouds.png'
//import gsap from 'gsap';

const IMAGES = [
  {src: idx_0, 'speedx': 0.3, 'speedy': 0.38, 'distance': -200},
  {src: idx_1, 'speedx': 0.25, 'speedy': 0.32, 'distance': 850},
  {src: idx_2, 'speedx': 0.125, 'speedy': 0.305, 'distance': 1100},
  {src: idx_3, 'speedx': 0.16, 'speedy': 0.28, 'distance': 1400},
  {src: idx_4, 'speedx': 0.1, 'speedy': 0.155, 'distance': 1700},
  {src: idx_5, 'speedx': 0.065, 'speedy': 0.11, 'distance': 1800},
  {src: idx_6, 'speedx': 0.135, 'speedy': 0.105, 'distance': 1900},
  {src: idx_7, 'speedx': 0.08, 'speedy': 0.1, 'distance': 2000},
  {src: idx_8, 'speedx': 0.059, 'speedy': 0.08, 'distance': 2300},
];

const Home = () => {
  const year = new Date().getFullYear();
  const xValue = useRef(0);
  const yValue = useRef(0);
  
  const parallaxRefs = useRef<(HTMLImageElement | HTMLDivElement | null)[]>([]);
  //const timeline = gsap.timeline();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      xValue.current = e.clientX - window.innerWidth / 2;
      yValue.current = e.clientY - window.innerHeight / 2;

      parallaxRefs.current.forEach(el => {
        if(el) {
          const speedx = parseFloat(el.dataset.speedx ?? '1');
          const speedy = parseFloat(el.dataset.speedy ?? '1');
          
          el.style.transform = `
            translateX(calc(-50% + ${xValue.current * speedx}px)) 
            translateY(calc(-50% + ${yValue.current * speedy}px)) 
          `;
        }
      });
    }

    window.addEventListener('mousemove', handleMouseMove);

    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // GSAP Animation

    // Array.from(parallaxRefs.current.filter(el => el && !el.classList.contains('text'))).forEach(el => {
    //   if (el && el.offsetHeight && el.dataset.distance) {
    //     timeline.from(el, {
    //       top: `${el.offsetHeight / 2 + +el.dataset.distance}px`,
    //       duration: 3.5,
    //       ease: 'power3.inOut'
    //     }, '1');
    //   }
    // })

  return (
    <main>
      <div className="vignette"></div>

      {
        IMAGES.map((obj, idx) => (
          <img 
            key={idx}
            ref={el => {parallaxRefs.current[idx] = el}} 
            src={obj.src}
            data-speedx={obj['speedx']}
            data-speedy={obj['speedy']}
            data-distance={obj['distance']}
            className={`parallax idx-${idx}`}
            alt=''
          />
        ))
      }

      <div className='text parallax' data-speedx='0.125' data-speedy='0.125' data-distance='0' ref={el => {parallaxRefs.current[IMAGES.length] = el}}>
        <h2>congreso</h2>
        <h1><span>proxy</span><span>{year + 1}</span></h1>
      </div>
      {/* <button>Adquiere tus boletos</button> */}
      <RetroButton>Adquiere tus boletos</RetroButton>
    </main>
  ); 
}

export default Home;
