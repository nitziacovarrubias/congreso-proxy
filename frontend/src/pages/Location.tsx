import React from "react";
import LocationSection from "../components/Location/LocationSection.tsx";

export default function Sponsors() {
    return (
        <>
            <LocationSection
                venueName="Auditorio de Teatro COBACH Villa de Seris"
                addressLine="Blvd. Agustín de Vildósola"
                cityLine="Hermosillo, Sonora, México"
                mapsUrl="https://www.google.com/maps/search/?api=1&query=Auditorio+de+Teatro+COBACH+Villa+de+Seris+Hermosillo"
                embedUrl="https://www.google.com/maps?q=Auditorio+de+Teatro+COBACH+Villa+de+Seris+Hermosillo&output=embed"
            />
        </>
    );
}