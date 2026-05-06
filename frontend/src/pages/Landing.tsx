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
