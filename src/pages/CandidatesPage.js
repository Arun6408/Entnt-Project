import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  PlusIcon, 
  FunnelIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { DatabaseService } from '../services/database';
import { CANDIDATE_STAGES, STAGE_LABELS, STAGE_COLORS } from '../types';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import SearchInput from '../components/ui/SearchInput';
import Modal, { ModalBody, ModalFooter } from '../components/ui/Modal';
import { useSearch } from '../hooks/useSearch';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [deletingCandidate, setDeletingCandidate] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50); // Show 50 candidates per page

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
    stage: searchParams.get('stage') || '',
    jobId: searchParams.get('jobId') || '',
  });

  const loadCandidates = React.useCallback(async () => {
    try {
      setLoading(true);
      const candidatesData = await DatabaseService.getCandidates(filters);
      console.log('Loaded candidates:', candidatesData.length, 'candidates');
      console.log('First few candidates:', candidatesData.slice(0, 3));
      console.log('Sample candidate IDs:', candidatesData.slice(0, 5).map(c => c.id));
      setCandidates(candidatesData);
    } catch (error) {
      console.error('Error loading candidates:', error);
      toast.error('Failed to load candidates');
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
    loadCandidates();
  }, [loadCandidates]);

  useEffect(() => {
    // Update URL params when filters change
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.stage) params.set('stage', filters.stage);
    if (filters.jobId) params.set('jobId', filters.jobId);
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const handleCreateCandidate = async (candidateData) => {
    try {
      await DatabaseService.createCandidate(candidateData);
      toast.success('Candidate created successfully');
      setShowCreateModal(false);
      loadCandidates();
    } catch (error) {
      console.error('Error creating candidate:', error);
      toast.error('Failed to create candidate');
    }
  };

  const handleUpdateCandidate = async (candidateData) => {
    try {
      await DatabaseService.updateCandidate(editingCandidate.id, candidateData);
      toast.success('Candidate updated successfully');
      setEditingCandidate(null);
      loadCandidates();
    } catch (error) {
      console.error('Error updating candidate:', error);
      toast.error('Failed to update candidate');
    }
  };

  const handleDeleteCandidate = async () => {
    try {
      await DatabaseService.deleteCandidate(deletingCandidate.id);
      toast.success('Candidate deleted successfully');
      setDeletingCandidate(null);
      loadCandidates();
    } catch (error) {
      console.error('Error deleting candidate:', error);
      toast.error('Failed to delete candidate');
    }
  };

  const stageOptions = [
    { value: '', label: 'All Stages' },
    ...Object.values(CANDIDATE_STAGES).map(stage => ({
      value: stage,
      label: STAGE_LABELS[stage],
    })),
  ];

  // Pagination logic
  const totalPages = Math.ceil(candidates.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedCandidates = candidates.slice(startIndex, endIndex);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    // Scroll to top when changing pages
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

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
          <h1 className="text-2xl font-bold text-gray-900">Candidates</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage candidates and track their progress through the hiring pipeline
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button 
            variant="outline" 
            onClick={async () => {
              try {
                if (window.confirm('Are you sure you want to reset the database? This will delete all data and reseed with fresh data.')) {
                  console.log('Resetting database...');
                  await DatabaseService.clearAllData();
                  
                  // Re-seed the database
                  const { generateSeedData } = await import('../data/seedData');
                  const seedData = generateSeedData();
                  
                  // Add jobs
                  for (const job of seedData.jobs) {
                    await DatabaseService.createJob(job);
                  }
                  
                  // Add candidates
                  for (const candidate of seedData.candidates) {
                    await DatabaseService.createCandidate(candidate);
                  }
                  
                  // Add assessments
                  for (const assessment of seedData.assessments) {
                    await DatabaseService.createAssessment(assessment);
                  }
                  
                  console.log('Database reset and reseeded successfully!');
                  toast.success('Database reset successfully');
                  loadCandidates();
                }
              } catch (error) {
                console.error('Error resetting database:', error);
                toast.error('Failed to reset database');
              }
            }}
          >
            Reset Database
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Candidate
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardBody>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SearchInput
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Search candidates by name or email..."
              loading={isSearching || loading}
              className="w-full"
            />
            
            <Select
              options={stageOptions}
              value={filters.stage}
              className="px-4 py-2 border border-gray-300 rounded-md"
              onChange={(e) => setFilters({ ...filters, stage: e.target.value })}
            />
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setFilters({ search: '', stage: '', jobId: '' });
                  handleSearchChange('');
                }}
                disabled={!filters.search && !filters.stage && !filters.jobId}
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
          
          {/* Search results info */}
          {(filters.search || filters.stage) && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                {filters.search && (
                  <span>Searching for: <strong>"{filters.search}"</strong></span>
                )}
                {filters.stage && (
                  <span>Stage: <strong>{STAGE_LABELS[filters.stage] || filters.stage}</strong></span>
                )}
              </div>
              <span>
                {loading ? 'Loading...' : `${candidates.length} candidate${candidates.length !== 1 ? 's' : ''} found`}
              </span>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Candidates List */}
      <Card>
        <CardBody>
          {candidates.length === 0 ? (
            <div className="text-center py-12">
              <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No candidates found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filters.search || filters.stage || filters.jobId
                  ? 'Try adjusting your search criteria.'
                  : 'Get started by adding a new candidate.'
                }
              </p>
              {!filters.search && !filters.stage && !filters.jobId && (
                <div className="mt-6">
                  <Button onClick={() => setShowCreateModal(true)}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Add Candidate
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Candidates List */}
              <div className="space-y-3">
                {paginatedCandidates.map((candidate) => (
                  <div key={candidate.id} className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                          <span className="text-lg font-medium text-primary-600">
                            {candidate.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {candidate.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {candidate.email}
                        </p>
                        {candidate.phone && (
                          <p className="text-sm text-gray-500 truncate">
                            {candidate.phone}
                          </p>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STAGE_COLORS[candidate.stage]}`}>
                          {STAGE_LABELS[candidate.stage]}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Link to={`/candidates/${candidate.id}`}>
                        <Button variant="outline" size="sm">
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                      </Link>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingCandidate(candidate)}
                      >
                        <PencilIcon className="h-4 w-4" />
                      </Button>
                      
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeletingCandidate(candidate)}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
                  <div className="flex flex-1 justify-between sm:hidden">
                    <Button
                      variant="outline"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                  <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                        <span className="font-medium">{Math.min(endIndex, candidates.length)}</span> of{' '}
                        <span className="font-medium">{candidates.length}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                          className="rounded-l-md"
                        >
                          Previous
                        </Button>
                        
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? "primary" : "outline"}
                              size="sm"
                              onClick={() => handlePageChange(pageNum)}
                              className="rounded-none border-l-0"
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          className="rounded-r-md border-l-0"
                        >
                          Next
                        </Button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Create Candidate Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add New Candidate"
        size="md"
      >
        <ModalBody>
          <CandidateForm
            onSubmit={handleCreateCandidate}
            onCancel={() => setShowCreateModal(false)}
          />
        </ModalBody>
      </Modal>

      {/* Edit Candidate Modal */}
      <Modal
        isOpen={!!editingCandidate}
        onClose={() => setEditingCandidate(null)}
        title="Edit Candidate"
        size="md"
      >
        <ModalBody>
          <CandidateForm
            initialData={editingCandidate}
            onSubmit={handleUpdateCandidate}
            onCancel={() => setEditingCandidate(null)}
          />
        </ModalBody>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingCandidate}
        onClose={() => setDeletingCandidate(null)}
        title="Delete Candidate"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-500">
            Are you sure you want to delete "{deletingCandidate?.name}"? This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeletingCandidate(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteCandidate}>
            Delete
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

// Simple Candidate Form Component
function CandidateForm({ initialData, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    stage: initialData?.stage || CANDIDATE_STAGES.APPLIED,
    jobId: initialData?.jobId || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      toast.error('Name and email are required');
      return;
    }
    onSubmit(formData);
  };

  const stageOptions = Object.values(CANDIDATE_STAGES).map(stage => ({
    value: stage,
    label: STAGE_LABELS[stage],
  }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Full Name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      
      <Input
        label="Email"
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        required
      />
      
      <Input
        label="Phone"
        value={formData.phone}
        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
      />
      
      <Select
        label="Stage"
        options={stageOptions}
        value={formData.stage}
        onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
      />
      
      <div className="flex justify-end space-x-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initialData ? 'Update Candidate' : 'Add Candidate'}
        </Button>
      </div>
    </form>
  );
}