import './RetroButton.css';
import type { ReactNode } from 'react';

type RetroButtonProps = {
  children: ReactNode;
};

const RetroButton = ({ children }: RetroButtonProps) => {
  return (
      <div id="intro-content" className="center-content">
        <div className="center-content-inner">
          <div className="content-section content-section-margin">
            <div className="content-section-grid clearfix">
              <a href="#" className="button nav-link">
                <div className="bottom"></div>
                <div className="top">
                  <div className="label">{children}</div>
                  <div className="button-border button-border-left"></div>
                  <div className="button-border button-border-top"></div>
                  <div className="button-border button-border-right"></div>
                  <div className="button-border button-border-bottom"></div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
  );
};

export default RetroButton;