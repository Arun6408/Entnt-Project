import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  PlusIcon, 
  FunnelIcon,
  ArchiveBoxIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { DatabaseService } from '../services/database';
import { JOB_STATUS } from '../types';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import SearchInput from '../components/ui/SearchInput';
import Modal, { ModalBody, ModalFooter } from '../components/ui/Modal';
import JobForm from '../components/forms/JobForm';
import { useSearch } from '../hooks/useSearch';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [deletingJob, setDeletingJob] = useState(null);

  // Search functionality
  const { 
    searchValue, 
    debouncedValue, 
    isSearching, 
    handleSearchChange 
  } = useSearch(searchParams.get('search') || '', 300);

  // Filters
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
  });

  const loadJobs = React.useCallback(async () => {
    try {
      setLoading(true);
      const jobsData = await DatabaseService.getJobs(filters);
      setJobs(jobsData);
    } catch (error) {
      console.error('Error loading jobs:', error);
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Update filters when debounced search value changes
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      search: debouncedValue
    }));
  }, [debouncedValue]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    // Update URL params when filters change
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.status) params.set('status', filters.status);
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const handleCreateJob = async (jobData) => {
    try {
      await DatabaseService.createJob(jobData);
      toast.success('Job created successfully');
      setShowCreateModal(false);
      loadJobs();
    } catch (error) {
      console.error('Error creating job:', error);
      toast.error('Failed to create job');
    }
  };

  const handleUpdateJob = async (jobData) => {
    try {
      await DatabaseService.updateJob(editingJob.id, jobData);
      toast.success('Job updated successfully');
      setEditingJob(null);
      loadJobs();
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error('Failed to update job');
    }
  };

  const handleArchiveJob = async (job) => {
    try {
      const newStatus = job.status === JOB_STATUS.ACTIVE ? JOB_STATUS.ARCHIVED : JOB_STATUS.ACTIVE;
      await DatabaseService.updateJob(job.id, { status: newStatus });
      toast.success(`Job ${newStatus === JOB_STATUS.ARCHIVED ? 'archived' : 'unarchived'} successfully`);
      loadJobs();
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error('Failed to update job status');
    }
  };

  const handleDeleteJob = async () => {
    try {
      await DatabaseService.deleteJob(deletingJob.id);
      toast.success('Job deleted successfully');
      setDeletingJob(null);
      loadJobs();
    } catch (error) {
      console.error('Error deleting job:', error);
      toast.error('Failed to delete job');
    }
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: JOB_STATUS.ACTIVE, label: 'Active' },
    { value: JOB_STATUS.ARCHIVED, label: 'Archived' },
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage job postings and track applications
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <PlusIcon className="h-5 w-5 mr-2" />
          Create Job
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardBody>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SearchInput
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Search jobs by title, description, or tags..."
              loading={isSearching || loading}
              className="w-full"
            />
            
            <Select
              options={statusOptions}
              value={filters.status}
              className="px-4 py-2 border border-gray-300 rounded-md"
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            />
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setFilters({ search: '', status: '' });
                  handleSearchChange('');
                }}
                disabled={!filters.search && !filters.status}
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
          
          {/* Search results info */}
          {(filters.search || filters.status) && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                {filters.search && (
                  <span>Searching for: <strong>"{filters.search}"</strong></span>
                )}
                {filters.status && (
                  <span>Status: <strong>{filters.status === JOB_STATUS.ACTIVE ? 'Active' : 'Archived'}</strong></span>
                )}
              </div>
              <span>
                {loading ? 'Loading...' : `${jobs.length} job${jobs.length !== 1 ? 's' : ''} found`}
              </span>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Jobs List */}
      <div className="grid gap-6">
        {jobs.length === 0 ? (
          <Card>
            <CardBody>
              <div className="text-center py-12">
                <ArchiveBoxIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No jobs found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {filters.search || filters.status 
                    ? 'Try adjusting your search criteria.'
                    : 'Get started by creating a new job posting.'
                  }
                </p>
                {!filters.search && !filters.status && (
                  <div className="mt-6">
                    <Button onClick={() => setShowCreateModal(true)}>
                      <PlusIcon className="h-5 w-5 mr-2" />
                      Create Job
                    </Button>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        ) : (
          jobs.map((job) => (
            <Card key={job.id}>
              <CardBody>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900">
                        {job.title}
                      </h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        job.status === JOB_STATUS.ACTIVE 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {job.status === JOB_STATUS.ACTIVE ? 'Active' : 'Archived'}
                      </span>
                    </div>
                    
                    <p className="mt-1 text-sm text-gray-500">
                      {job.location} • {job.type} • {job.department}
                    </p>
                    
                    {job.description && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                        {job.description}
                      </p>
                    )}
                    
                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="ml-4 flex items-center space-x-2">
                    <Link to={`/jobs/${job.id}`}>
                      <Button variant="outline" size="sm">
                        View
                      </Button>
                    </Link>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingJob(job)}
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleArchiveJob(job)}
                    >
                      <ArchiveBoxIcon className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeletingJob(job)}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))
        )}
      </div>

      {/* Create Job Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Job"
        size="lg"
      >
        <ModalBody>
          <JobForm
            onSubmit={handleCreateJob}
            onCancel={() => setShowCreateModal(false)}
          />
        </ModalBody>
      </Modal>

      {/* Edit Job Modal */}
      <Modal
        isOpen={!!editingJob}
        onClose={() => setEditingJob(null)}
        title="Edit Job"
        size="lg"
      >
        <ModalBody>
          <JobForm
            initialData={editingJob}
            onSubmit={handleUpdateJob}
            onCancel={() => setEditingJob(null)}
          />
        </ModalBody>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingJob}
        onClose={() => setDeletingJob(null)}
        title="Delete Job"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-500">
            Are you sure you want to delete "{deletingJob?.title}"? This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeletingJob(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteJob}>
            Delete
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
