import {ADV} from "../data/data.ts";
import Hero from "./components/Hero.tsx";
import Section from "./components/Section.tsx";
import HeroDownServices from "./components/HeroDown.tsx";
import AdvantageCard from "./components/AdvantageCard.tsx";
import SlideshowServices from "../shared/SlideshowServices.tsx";
import Container from "../shared/Container.tsx";
import HeroTypes from "./components/HeroTypes.tsx";
import PageTransition from "../components/motion/PageTransition.tsx";
import SEO from "../shared/SEO.tsx";
import {breadcrumbSchema, homeCrumb, orgRef, pageUrl, servicesCrumb} from "../shared/schema.ts";
import {useI18n} from "../shared/i18n/i18n.tsx";

export default function ServicePage() {
    const {t, lang} = useI18n();
    const serviceName =
        lang === "ro"
            ? "Dezvoltare aplicații web și soluții digitale"
            : lang === "en"
            ? "Web Application Development & Digital Solutions"
            : "Разработка веб-приложений и цифровых решений";

    // Business entity is emitted site-wide by <SEO>; here only page-specific data.
    const jsonldService = {
        "@context": "https://schema.org",
        "@type": "Service",
        name: serviceName,
        serviceType: serviceName,
        provider: orgRef,
        url: pageUrl("/service", lang),
        description: t("meta_service_desc"),
        areaServed: [
            {"@type": "Country", name: "Moldova"},
            {"@type": "Country", name: "Romania"}
        ],
    };

    const jsonldBreadcrumbs = breadcrumbSchema([homeCrumb(lang), servicesCrumb(lang)], lang);

    return (
        <PageTransition>
            <SEO
                titleKey="meta_service_title"
                descriptionKey="meta_service_desc"
                pathname="/service"
                structuredData={[jsonldService, jsonldBreadcrumbs]}
            />

            {/* Semantic top heading */}
            <h1 className="sr-only">
                {t("service_title_2", { defaultValue: "Разработка современных веб-приложений и цифровых решений" })}
            </h1>

            {/* Контент страницы */}
            <div className="pt-4">
                <SlideshowServices/>
            </div>
            <Hero/>
            <HeroDownServices/>
            <HeroTypes/>
            <Section titleKey="service_title" leadKey="service_lead">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <AdvantageCard titleKey="adv_quality_title" descKey="adv_quality_desc" s={ADV[0]}/>
                    <AdvantageCard titleKey="adv_custom_title" descKey="adv_custom_desc" s={ADV[1]}/>
                    <AdvantageCard titleKey="adv_consult_title" descKey="adv_consult_desc" s={ADV[2]}/>
                </div>
            </Section>

            {/* Direct Call Banner */}
            <Container>
                <div className="mt-8 mb-16 rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-primary/5 p-8 sm:p-10 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-primary mb-1">
                            {lang === "ro" ? "Contact direct" : "Прямая связь"}
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                            {lang === "ro" ? "Discută proiectul" : "Обсудить проект"}
                        </h3>
                    </div>
                    <a
                        href="tel:+37379449334"
                        className="inline-flex items-center gap-3 rounded-2xl bg-primary text-primary-foreground px-8 py-4 text-xl sm:text-2xl font-bold tracking-tight shadow-md hover:brightness-110 active:scale-95 transition-all"
                    >
                        <span>+373 79 449334</span>
                    </a>
                </div>
            </Container>
        </PageTransition>
    );
}
