"use client";

import React, { useRef, useEffect, useState } from "react";
import ContactBoxingBusiness from "@/components/ContactBoxingBusiness";

const CONTACT_VIEWED_KEY = "about-section-viewed";

export default function Contact() {
  const [visible, setVisible] = useState(false);
  const [leftVisible, setLeftVisible] = useState(false);
  const sectionRef = useRef(null);
  const leftRef = useRef(null);

  // Section fade-in animation
  useEffect(() => {
    if (localStorage.getItem(CONTACT_VIEWED_KEY) === "true") {
      setVisible(true);
      setLeftVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          localStorage.setItem(CONTACT_VIEWED_KEY, "true");
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Child animation
  useEffect(() => {
    if (!visible) return;

    const leftObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLeftVisible(true);
          leftObs.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (leftRef.current) leftObs.observe(leftRef.current);
    return () => leftObs.disconnect();
  }, [visible]);

  return (
    <section
      ref={sectionRef}
      className="dark:bg-black bg-transparent text-current py-10 md:py-16 font-sans transition-colors duration-300"
    >
      <div className="w-full mx-auto">
        <div
          ref={leftRef}
          className={`transition-all duration-1000 ease-out ${
            leftVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8 pointer-events-none"
          }`}
        >
          <ContactBoxingBusiness />
        </div>
      </div>
    </section>
  );
}
