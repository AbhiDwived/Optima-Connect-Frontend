"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, Shield, Scale, AlertCircle, HelpCircle, Mail } from "lucide-react";
import GrievanceOfficerSection from "../components/ui/GrievanceOfficerSection";

const TermsOfUseClient = () => {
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
                    <span className="text-slate-900 font-medium">Terms of Use</span>
                </nav>

                <div className="text-center mb-16">
                    <div className="w-16 h-16 bg-accent-orange text-white flex items-center justify-center rounded-2xl shadow-lg mb-6 mx-auto">
                        <FileText size={32} />
                    </div>
                    <h1 className="text-4xl lg:text-5xl font-extrabold text-navy-blue mb-4">Terms of Use</h1>
                    <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                        Understanding your rights and responsibilities when using Optima Connect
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
                                <Shield size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Acceptance of Terms</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            By accessing or using our website, you agree to be bound by these Terms of Use and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using or accessing this site.
                        </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-orange-50 text-accent-orange-dark rounded-xl">
                                <FileText size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Use License</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-4 text-lg">
                            <p>
                                Permission is granted to temporarily download one copy of the materials (information or software) on our website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license, you may not:
                            </p>
                            <ul className="list-disc pl-6 space-y-2 marker:text-accent-orange">
                                <li>modify or copy the materials;</li>
                                <li>use the materials for any commercial purpose, or for any public display (commercial or non-commercial);</li>
                                <li>attempt to decompile or reverse engineer any software contained on our website;</li>
                                <li>remove any copyright or other proprietary notations from the materials; or</li>
                                <li>transfer the materials to another person or "mirror" the materials on any other server.</li>
                            </ul>
                            <p className="mt-4 pt-4 border-t border-slate-50 italic">
                                This license shall automatically terminate if you violate any of these restrictions and may be terminated by us at any time. Upon terminating your viewing of these materials or upon the termination of this license, you must destroy any downloaded materials in your possession whether in electronic or printed format.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
                                <AlertCircle size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Disclaimer</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            The materials on our website are provided on an 'as is' basis. We make no warranties, expressed or implied, and hereby disclaim and negate all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
                        </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                                <Scale size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Limitations</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg text-justify">
                            In no event shall we or our suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on our website, even if we or an authorized representative has been notified orally or in writing of the possibility of such damage.
                        </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                                <HelpCircle size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Revisions and Errata</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            The materials appearing on our website may include technical, typographical, or photographic errors. We do not warrant that any of the materials on our website are accurate, complete, or current. We may make changes to the materials contained on our website at any time without notice, but we do not make any commitment to update the materials.
                        </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-navy-blue text-white rounded-xl">
                                <Scale size={24} />
                            </div>
                            <h2 className="text-2xl font-bold text-navy-blue">Governing Law</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            These terms and conditions are governed by and construed in accordance with the laws of India and you irrevocably submit to the exclusive jurisdiction of the courts in that location.
                        </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="bg-gradient-to-br from-navy-blue to-slate-800 p-10 rounded-3xl shadow-xl text-white">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-accent-orange text-white rounded-xl">
                                <Mail size={24} />
                            </div>
                            <h2 className="text-2xl font-bold">Contact Us</h2>
                        </div>
                        <p className="text-slate-300 mb-6 text-lg">
                            If you have any questions or concerns regarding our Terms of Use, please feel free to reach out to our legal team.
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

export default TermsOfUseClient;
