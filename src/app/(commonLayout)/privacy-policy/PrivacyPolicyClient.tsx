"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, Database, Cookie, Lock, Globe, RefreshCcw, Mail } from "lucide-react";
import GrievanceOfficerSection from "../components/ui/GrievanceOfficerSection";

const PrivacyPolicyClient = () => {
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: { duration: 0.5 }
        }
    };

    return (
        <div className="bg-slate-50 min-h-screen text-slate-800 pb-20 pt-6 sm:pt-10">
            <section className="container mx-auto px-4 max-w-4xl">
                {/* Visual Breadcrumb */}
                <nav
                    aria-label="Breadcrumb"
                    className="text-xs sm:text-sm text-slate-500 mb-6 flex items-center gap-1.5"
                >
                    <Link href="/" className="hover:text-orange-600 transition-colors">
                        Home
                    </Link>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-900 font-medium">Privacy Policy</span>
                </nav>

                <div className="text-center mb-16">
                    <div className="w-16 h-16 bg-accent-orange text-white flex items-center justify-center rounded-2xl shadow-lg mb-6 mx-auto">
                        <ShieldCheck size={32} />
                    </div>
                    <h1 className="text-4xl lg:text-5xl font-extrabold text-navy-blue mb-4">Privacy Policy</h1>
                    <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                        Your privacy is our priority. Learn how we collect, use, and protect your data.
                    </p>
                    <div className="w-20 h-1 bg-accent-orange mx-auto mt-6 rounded-full"></div>
                </div>

                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    className="space-y-12"
                >
                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                                <Database size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Information Collection and Use</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed text-lg space-y-4">
                            <p>
                                We collect various types of information when you use our services, including personal information such as your name, email address, phone number, shipping address, and payment details. This information is used to process your orders, provide customer support, personalize your experience, and communicate with you about our products, services, and promotions.
                            </p>
                            <p>
                                We also collect non-personal information such as your IP address, browser type, device information, and browsing behavior. This information is used for analytical purposes to improve our website's functionality, performance, and user experience.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-orange-50 text-accent-orange-dark rounded-xl">
                                <Cookie size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Cookie Policy</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed text-lg space-y-4">
                            <p>
                                We use cookies, web beacons, and similar technologies to track your preferences, analyze traffic patterns, and customize your experience on our website. Cookies are small text files that are stored on your device when you visit our website. They help us remember your preferences, provide personalized recommendations, and deliver targeted advertisements based on your interests.
                            </p>
                            <p>
                                You can control and manage cookies through your browser settings. Please note that disabling cookies may affect your browsing experience and limit the functionality of certain features on our website.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                                <Lock size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Data Security</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed text-lg space-y-4">
                            <p>
                                We prioritize the security of your personal information and implement industry-standard measures to protect it from unauthorized access, disclosure, alteration, and destruction. Our website is secured with SSL encryption to ensure the confidentiality of your data during transmission.
                            </p>
                            <p className="italic border-l-4 border-accent-orange pl-4 bg-slate-50 py-2 rounded-r-lg">
                                Despite our best efforts to secure your information, no method of transmission over the internet or electronic storage is 100% secure. Therefore, we cannot guarantee absolute security, but we continuously monitor and update our security measures to mitigate risks and safeguard your data.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                                <Globe size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Third-Party Services</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed text-lg space-y-4">
                            <p>
                                We may engage third-party service providers to perform various functions on our behalf, such as order processing, payment processing, shipping, and marketing. These service providers have access to your personal information only to the extent necessary to perform their designated functions and are obligated to maintain the confidentiality and security of your data.
                            </p>
                            <p>
                                Additionally, our website may contain links to third-party websites or services that are not operated or controlled by us. We are not responsible for the privacy practices or content of these third-party websites and encourage you to review their privacy policies before providing any personal information.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                                <RefreshCcw size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Changes to Privacy Policy</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed text-lg space-y-4">
                            <p>
                                We reserve the right to update or modify our privacy policy at any time, and any changes will be effective immediately upon posting on this page. We encourage you to review this privacy policy periodically for updates and changes.
                            </p>
                            <p className="font-semibold">
                                By continuing to use our website after the posting of any changes to this privacy policy, you acknowledge and agree to the updated terms and practices outlined herein.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-gradient-to-br from-navy-blue to-slate-800 p-10 rounded-3xl shadow-xl text-white">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-accent-orange text-white rounded-xl">
                                <Mail size={24} />
                            </div>
                            <h2 className="text-2xl font-bold">Contact Us</h2>
                        </div>
                        <p className="text-slate-300 mb-6 text-lg">
                            If you have any questions, concerns, or feedback regarding our privacy policy or practices, please contact us. We value your privacy and are committed to addressing any issues promptly and transparently.
                        </p>
                        <a
                            href="mailto:info@optimaconnect.in"
                            className="inline-flex items-center px-6 py-3 bg-accent-orange hover:bg-orange-600 text-white font-bold rounded-xl transition-colors shadow-lg"
                        >
                            info@optimaconnect.in
                        </a>
                    </motion.div>

                    <GrievanceOfficerSection />
                </motion.div>
            </section>
        </div>
    );
};

export default PrivacyPolicyClient;
