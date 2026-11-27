"use client";

import React from "react";
import { ShieldCheck, Mail, Phone, MapPin, Clock } from "lucide-react";

export default function GrievanceOfficerSection() {
  return (
    <section className="mt-12 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-orange-50 text-accent-orange flex items-center justify-center font-bold">
          <ShieldCheck className="w-6 h-6 text-accent-orange-dark" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-blue">
            Grievance Redressal & Nodal Officer
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            In accordance with Consumer Protection (E-Commerce) Rules, 2020 & Information Technology Rules, 2021
          </p>
        </div>
      </div>

      <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-3 mb-6">
        <p>
          For consumer complaints, statutory escalations, or content grievances, you may contact our designated Grievance Officer & Nodal Officer:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 bg-slate-50 p-5 rounded-2xl border border-slate-100">
        <div className="space-y-2">
          <p>
            <span className="font-semibold text-slate-900">Designation:</span> Grievance Officer & Nodal Officer
          </p>
          <p>
            <span className="font-semibold text-slate-900">Entity:</span> Optima Connect (Optima Connect Private Limited)
          </p>
          <p className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent-orange shrink-0" />
            <span className="font-semibold text-slate-900">Email:</span>
            <a href="mailto:info@optimaconnect.in" className="text-accent-orange hover:underline font-medium">
              info@optimaconnect.in
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-accent-orange shrink-0" />
            <span className="font-semibold text-slate-900">Phone:</span>
            <a href="tel:+919818230418" className="text-accent-orange hover:underline font-medium">
              +91 98182 30418
            </a>
          </p>
        </div>

        <div className="space-y-2">
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-accent-orange shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold text-slate-900">Postal Address:</span> Registered Office: Plot No. 48, Pocket-1, Jasola, New Delhi - 110025, India
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-accent-orange shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold text-slate-900">Resolution SLA:</span> Acknowledgment within 48 hours; resolution within 30 days from complaint receipt.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
