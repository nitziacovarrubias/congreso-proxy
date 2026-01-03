const AboutHighlights = () => {
    return (
        <ul className="about__ul">
            <li className="about__li">
                <span className="about__icon" aria-hidden="true">◆</span>
                <span>
                    <b>Conferencias con expertos</b> Charlas con profesionistas, egresados y empresas sobre tecnología actual.
                </span>
            </li>

            <li className="about__li">
                <span className="about__icon" aria-hidden="true">◆</span>
                <span>
                    <b>Talleres prácticos</b> Actividades para aplicar herramientas y metodologías usadas en la industria.
                </span>
            </li>

            <li className="about__li">
                <span className="about__icon" aria-hidden="true">◆</span>
                <span>
                    <b>Constancia y créditos</b> Participación con constancia y posibilidad de créditos académicos.
                </span>
            </li>

            <li className="about__li">
                <span className="about__icon" aria-hidden="true">◆</span>
                <span>
                    <b>Comunidad y vinculación</b> Conecta con estudiantes, patrocinadores y oportunidades del sector.
                </span>
            </li>
        </ul>
    );
};

export default AboutHighlights;
