import './Section.css';

const Section = ({id, children, ...props}) => {
  return (
    <section id={id} {...props}>
      { children }
    </section>
  );
};

export default Section;