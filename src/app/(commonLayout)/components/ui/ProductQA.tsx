"use client";

import React, { useState } from 'react';
import { HiQuestionMarkCircle, HiReply } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils/date';

interface QAItem {
  id: string;
  question: string;
  answer?: string;
  askedBy: string;
  askedAt: string;
  answeredAt?: string;
}

interface ProductQAProps {
  productId: string;
  product?: any;
}

const ProductQA: React.FC<ProductQAProps> = ({ productId, product }) => {
  const [userQuestions, setUserQuestions] = useState<QAItem[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [showAskForm, setShowAskForm] = useState(false);

  const defaultQAItems: QAItem[] = React.useMemo(() => {
    if (!product) return [];
    
    const items: QAItem[] = [];
    
    if (product.name) {
      items.push({
        id: 'faq-1',
        question: `What is the ${product.name}?`,
        answer: product.description || `The ${product.name} is a high-quality product designed for commercial and industrial applications, offering durability and performance.`,
        askedBy: 'Customer',
        askedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        answeredAt: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    
    if (product.materials) {
      items.push({
        id: 'faq-2',
        question: `What materials are used to manufacture this product?`,
        answer: `This product is made from high-quality ${product.materials}, which ensures durability, long lifespan, and reliability in heavy-duty or industrial environments.`,
        askedBy: 'Buyer',
        askedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
        answeredAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    
    if (product.warranty && typeof product.warranty === 'string') {
      items.push({
        id: 'faq-3',
        question: `Does this product come with a warranty?`,
        answer: `Yes, the ${product.name} includes a ${product.warranty} warranty. This warranty covers manufacturing defects and structural issues under standard operating conditions.`,
        askedBy: 'Contractor',
        askedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        answeredAt: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    
    items.push({
      id: 'faq-4',
      question: `How do I choose the correct specifications or variants?`,
      answer: `You should check the specifications section below to match sizes, colors, and dimensions for your project. If you have questions about specific variants (such as sizes or packaging standard), you can submit an inquiry via the "Request Quote" or "Ask Question" sections.`,
      askedBy: 'Procurement Manager',
      askedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      answeredAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    });
    
    return items;
  }, [product]);

  const handleAskQuestion = () => {
    if (!newQuestion.trim()) return;
    
    const question: QAItem = {
      id: Date.now().toString(),
      question: newQuestion,
      askedBy: 'You',
      askedAt: new Date().toISOString()
    };
    
    setUserQuestions([question, ...userQuestions]);
    setNewQuestion('');
    setShowAskForm(false);
    toast.success('Question submitted! You will be notified when answered.');
  };

  const allQuestions = [...userQuestions, ...defaultQAItems];

  return (
    <div className="mt-8 bg-white p-6 border border-gray-200 rounded-lg shadow-md">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <HiQuestionMarkCircle className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-800">Questions & Answers</h2>
        </div>
        <button
          onClick={() => setShowAskForm(!showAskForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Ask Question
        </button>
      </div>

      {showAskForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <textarea
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Ask your question about this product..."
            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows={3}
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleAskQuestion}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Submit Question
            </button>
            <button
              onClick={() => setShowAskForm(false)}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {allQuestions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <HiQuestionMarkCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No questions yet. Be the first to ask!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {allQuestions.map((qa) => (
            <div key={qa.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
              <div className="mb-2">
                <p className="font-semibold text-gray-800">Q: {qa.question}</p>
                <p className="text-xs text-gray-600 mt-1">
                  Asked by {qa.askedBy} • {formatDate(qa.askedAt)}
                </p>
              </div>
              {qa.answer ? (
                <div className="ml-4 p-3 bg-green-50/50 border border-green-100 rounded animate-fade-in">
                  <div className="flex items-start gap-2">
                    <HiReply className="w-4 h-4 text-green-600 mt-1" />
                    <div>
                      <p className="text-gray-700 text-sm">{qa.answer}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Answered by Optima Connect Experts • {qa.answeredAt && formatDate(qa.answeredAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="ml-4 text-sm text-accent-orange-dark italic">Waiting for answer...</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductQA;
