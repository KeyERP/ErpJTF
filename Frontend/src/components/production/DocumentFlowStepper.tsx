import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { 
  TrendingUp, 
  FileCheck2, 
  Layers, 
  ArrowRightLeft, 
  CheckCircle2, 
  ChevronRight,
  PlusCircle
} from 'lucide-react';

export type WorkflowStep = 'forecast' | 'material_request' | 'job_order' | 'internal_issue' | 'fgrn';

interface DocumentFlowStepperProps {
  activeStep?: WorkflowStep;
  compact?: boolean;
}

export const DocumentFlowStepper: React.FC<DocumentFlowStepperProps> = ({ activeStep, compact = false }) => {
  const { currentTheme } = useTheme();
  const navigate = useNavigate();
  const isDark = currentTheme === 'theme_dark_pro';

  const steps = [
    {
      id: 'forecast' as WorkflowStep,
      title: '1. Demand Forecast',
      subtitle: 'Create forecast entry for Coil pipes / items',
      icon: TrendingUp,
      route: '/demand-forecasting/entry',
      createRoute: '/demand-forecasting/entry/new',
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-500/10 text-amber-500 border-amber-500/20'
    },
    {
      id: 'material_request' as WorkflowStep,
      title: '2. Material Request / PO',
      subtitle: 'Admin approves & requests raw materials / procurement',
      icon: FileCheck2,
      route: '/production/material-requests',
      createRoute: '/production/material-requests/create',
      color: 'from-blue-500 to-indigo-600',
      badgeColor: 'bg-blue-500/10 text-blue-500 border-blue-500/20'
    },
    {
      id: 'job_order' as WorkflowStep,
      title: '3. Job Order',
      subtitle: 'Record stock items input to production plant',
      icon: Layers,
      route: '/production/job-orders',
      createRoute: '/production/job-orders/create',
      color: 'from-indigo-500 to-violet-600',
      badgeColor: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20'
    },
    {
      id: 'internal_issue' as WorkflowStep,
      title: '4. Internal Issue (IID)',
      subtitle: 'Issue materials from warehouse to factory floor',
      icon: ArrowRightLeft,
      route: '/production/internal-issues',
      createRoute: '/production/internal-issues/create',
      color: 'from-rose-500 to-pink-600',
      badgeColor: 'bg-rose-500/10 text-rose-500 border-rose-500/20'
    },
    {
      id: 'fgrn' as WorkflowStep,
      title: '5. Finished Goods GRN',
      subtitle: 'Receive produced Coil pipes back into stock',
      icon: CheckCircle2,
      route: '/production/fgrn',
      createRoute: '/production/fgrn/create',
      color: 'from-emerald-500 to-teal-600',
      badgeColor: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
    }
  ];

  if (compact) {
    return (
      <div className={`p-4 rounded-2xl border mb-6 ${isDark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-slate-200 shadow-sm'}`}>
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider opacity-60 mb-3">
          <span>Production Document Flow</span>
          <span>5 Stages</span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                onClick={() => navigate(step.route)}
                className={`p-2.5 rounded-xl border flex flex-col items-center text-center gap-1.5 transition-all text-xs ${
                  isActive 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-500/30' 
                    : isDark 
                      ? 'bg-gray-900/60 border-gray-700/80 hover:bg-gray-700 text-gray-300' 
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Icon size={16} className={isActive ? 'text-white' : 'opacity-70'} />
                <span className="font-bold line-clamp-1">{step.title.split('. ')[1]}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-6 rounded-3xl border mb-8 ${isDark ? 'bg-gray-800/90 border-gray-700' : 'bg-white border-slate-200 shadow-lg'}`}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200/10 gap-4">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.2em] text-indigo-500 mb-1">
            End-to-End Pipeline
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Production & Planning Document Flow</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/demand-forecasting/entry/new')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md shadow-indigo-500/20"
          >
            <PlusCircle size={14} />
            <span>New Forecast Entry</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeStep === step.id;

          return (
            <div key={step.id} className="relative flex flex-col h-full group">
              <div 
                onClick={() => navigate(step.route)}
                className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex-1 flex flex-col justify-between relative overflow-hidden ${
                  isActive 
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-700 text-white border-indigo-600 shadow-xl ring-4 ring-indigo-500/20' 
                    : isDark 
                      ? 'bg-gray-900/80 border-gray-700 hover:border-gray-600 hover:bg-gray-900' 
                      : 'bg-slate-50/80 border-slate-200 hover:border-indigo-300 hover:bg-white shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-xl ${isActive ? 'bg-white/20 text-white' : `${step.badgeColor} border`}`}>
                      <Icon size={20} />
                    </div>
                    {idx < steps.length - 1 && (
                      <ChevronRight size={16} className={`hidden md:block ${isActive ? 'text-indigo-200' : 'opacity-30'}`} />
                    )}
                  </div>

                  <h3 className="font-bold text-sm leading-tight mb-1">{step.title}</h3>
                  <p className={`text-xs leading-relaxed ${isActive ? 'text-indigo-100' : 'opacity-60'}`}>
                    {step.subtitle}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/10 flex items-center justify-between text-[11px]">
                  <span className={`font-semibold ${isActive ? 'text-white' : 'text-indigo-500 group-hover:underline'}`}>
                    View List ➔
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(step.createRoute);
                    }}
                    title={`Create ${step.title.split('. ')[1]}`}
                    className={`p-1 rounded-md transition-colors ${
                      isActive ? 'bg-white/20 hover:bg-white/30 text-white' : 'hover:bg-indigo-500/10 text-indigo-500'
                    }`}
                  >
                    <PlusCircle size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DocumentFlowStepper;
