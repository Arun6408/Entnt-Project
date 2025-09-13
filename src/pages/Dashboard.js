import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DatabaseService } from '../services/database';
import { 
  BriefcaseIcon, 
  UsersIcon, 
  ClipboardDocumentListIcon,
  ChartBarIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { STAGE_LABELS } from '../types';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalCandidates: 0,
    recentCandidates: [],
    stageDistribution: {},
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [jobStats, candidateStats, recentCandidates] = await Promise.all([
        DatabaseService.getStats(),
        DatabaseService.getCandidates({}),
        DatabaseService.getCandidates({}).then(candidates => 
          candidates.slice(0, 5)
        ),
      ]);

      // Calculate stage distribution
      const stageDistribution = candidateStats.reduce((acc, candidate) => {
        acc[candidate.stage] = (acc[candidate.stage] || 0) + 1;
        return acc;
      }, {});

      // Get active jobs count
      const activeJobs = await DatabaseService.getJobs({ status: 'active' });

      setStats({
        totalJobs: jobStats.jobs,
        activeJobs: activeJobs.length,
        totalCandidates: jobStats.candidates,
        recentCandidates,
        stageDistribution,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      name: 'Total Jobs',
      value: stats.totalJobs,
      icon: BriefcaseIcon,
      color: 'bg-blue-500',
      href: '/jobs',
    },
    {
      name: 'Active Jobs',
      value: stats.activeJobs,
      icon: BriefcaseIcon,
      color: 'bg-green-500',
      href: '/jobs?status=active',
    },
    {
      name: 'Total Candidates',
      value: stats.totalCandidates,
      icon: UsersIcon,
      color: 'bg-purple-500',
      href: '/candidates',
    },
    {
      name: 'Assessments',
      value: stats.totalCandidates > 0 ? Math.floor(stats.totalCandidates / 3) : 0,
      icon: ClipboardDocumentListIcon,
      color: 'bg-orange-500',
      href: '/assessments',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of your hiring pipeline and recent activity
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Link
            key={stat.name}
            to={stat.href}
            className="relative bg-white pt-5 px-4 pb-12 sm:pt-6 sm:px-6 shadow rounded-lg overflow-hidden hover:shadow-md transition-shadow"
          >
            <dt>
              <div className={`absolute ${stat.color} rounded-md p-3`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <p className="ml-16 text-sm font-medium text-gray-500 truncate">
                {stat.name}
              </p>
            </dt>
            <dd className="ml-16 pb-6 flex items-baseline sm:pb-7">
              <p className="text-2xl font-semibold text-gray-900">
                {stat.value.toLocaleString()}
              </p>
            </dd>
          </Link>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Candidates */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Recent Candidates
              </h3>
              <Link
                to="/candidates"
                className="text-sm font-medium text-primary-600 hover:text-primary-500"
              >
                View all
              </Link>
            </div>
            
            <div className="mt-5">
              <div className="space-y-3">
                {stats.recentCandidates.map((candidate) => (
                  <div key={candidate.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary-600">
                            {candidate.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {candidate.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {candidate.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        candidate.stage === 'hired' ? 'bg-green-100 text-green-800' :
                        candidate.stage === 'rejected' ? 'bg-red-100 text-red-800' :
                        candidate.stage === 'offer' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {STAGE_LABELS[candidate.stage]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pipeline Overview */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Pipeline Overview
            </h3>
            
            <div className="mt-5">
              <div className="space-y-4">
                {Object.entries(stats.stageDistribution).map(([stage, count]) => (
                  <div key={stage} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        <ClockIcon className="h-5 w-5 text-gray-400" />
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {STAGE_LABELS[stage]}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-500">{count}</span>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 h-2 rounded-full" 
                          style={{ 
                            width: `${stats.totalCandidates > 0 ? (count / stats.totalCandidates) * 100 : 0}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Quick Actions
          </h3>
          
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/jobs?action=create"
              className="relative rounded-lg border-2 border-dashed border-gray-300 p-6 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <div className="flex flex-col items-center">
                <BriefcaseIcon className="h-8 w-8 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  Create Job
                </span>
              </div>
            </Link>
            
            <Link
              to="/candidates?action=create"
              className="relative rounded-lg border-2 border-dashed border-gray-300 p-6 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <div className="flex flex-col items-center">
                <UsersIcon className="h-8 w-8 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  Add Candidate
                </span>
              </div>
            </Link>
            
            <Link
              to="/assessments"
              className="relative rounded-lg border-2 border-dashed border-gray-300 p-6 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <div className="flex flex-col items-center">
                <ClipboardDocumentListIcon className="h-8 w-8 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  Build Assessment
                </span>
              </div>
            </Link>
            
            <Link
              to="/candidates"
              className="relative rounded-lg border-2 border-dashed border-gray-300 p-6 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <div className="flex flex-col items-center">
                <ChartBarIcon className="h-8 w-8 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  View Pipeline
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
