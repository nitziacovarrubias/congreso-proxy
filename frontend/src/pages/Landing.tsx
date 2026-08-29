import { Helmet } from "react-helmet-async";
import Navbar from "../components/Navbar";
import Home from "./Home";
import AboutUs from "./AboutUs";
import Packages from "./Packages";
import Speakers from "./Speakers";
import Agenda from "./Agenda";
import Sponsors from "./Sponsors";
import Gallery from "./Gallery";
import Location from "./Location";
import Faq from "./Faq";
import Contact from "./Contact";

const Landing = () => {
    return (
        <>
            <Helmet>
            <title>
                Congreso PROXY 2026 | Hermosillo, Sonora
            </title>

            <meta
                name="description"
                content="Congreso PROXY 2026 conecta a estudiantes con la industria y el entorno profesional a través de conferencias, networking y experiencias en Hermosillo, Sonora."
            />

            <link
                rel="canonical"
                href="https://www.congresoproxy.com/"
            />

            <meta
                property="og:title"
                content="Congreso PROXY 2026 | Hermosillo, Sonora"
            />

            <meta
                property="og:description"
                content="Conecta con la industria, conoce a nuestros ponentes y vive Congreso PROXY 2026 en Hermosillo, Sonora."
            />

            <meta
                property="og:type"
                content="website"
            />

            <meta
                property="og:url"
                content="https://www.congresoproxy.com/"
            />

            <meta
                property="og:image"
                content="https://www.congresoproxy.com/og-image.png"
            />

            <meta
                name="twitter:card"
                content="summary_large_image"
            />

            <meta
                name="twitter:title"
                content="Congreso PROXY 2026 | Hermosillo, Sonora"
            />

            <meta
                name="twitter:description"
                content="Conecta con la industria, conoce a nuestros ponentes y vive Congreso PROXY 2026."
            />

            <meta
                name="twitter:image"
                content="https://www.congresoproxy.com/og-image.png"
            />
            </Helmet>

            <Navbar />
            <Home />
            <AboutUs />
            <Gallery />
            <Speakers />
            <Packages />
            <Agenda />
            <Location />
            <Sponsors />
            <Faq />
            <Contact />
        </>
    );
};

export default Landing;