import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  PlusIcon, 
  ClipboardDocumentListIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  BriefcaseIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { DatabaseService } from '../services/database';
import Button from '../components/ui/Button';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import SearchInput from '../components/ui/SearchInput';
import Modal, { ModalBody, ModalFooter } from '../components/ui/Modal';
import { useSearch } from '../hooks/useSearch';

export default function AssessmentsPage() {
  const [jobs, setJobs] = useState([]);
  const [allAssessments, setAllAssessments] = useState([]);
  const [filteredAssessments, setFilteredAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingAssessment, setDeletingAssessment] = useState(null);

  // Search functionality
  const { 
    searchValue, 
    debouncedValue, 
    isSearching, 
    handleSearchChange 
  } = useSearch('', 300);

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      const jobsData = await DatabaseService.getJobs({ status: 'active' });
      
      // Create mock assessments data based on jobs
      const assessmentsData = jobsData.map(job => ({
        id: `assessment-${job.id}`,
        jobId: job.id,
        jobTitle: job.title,
        title: `${job.title} Assessment`,
        questionCount: Math.floor(Math.random() * 10) + 5,
        responseCount: Math.floor(Math.random() * 20),
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      }));
      
      setJobs(jobsData);
      setAllAssessments(assessmentsData);
      setFilteredAssessments(assessmentsData);
    } catch (error) {
      console.error('Error loading assessments data:', error);
      toast.error('Failed to load assessments');
    } finally {
      setLoading(false);
    }
  }, []);

  // Filter assessments based on search
  useEffect(() => {
    if (!debouncedValue.trim()) {
      setFilteredAssessments(allAssessments);
    } else {
      const filtered = allAssessments.filter(assessment =>
        assessment.title.toLowerCase().includes(debouncedValue.toLowerCase()) ||
        assessment.jobTitle.toLowerCase().includes(debouncedValue.toLowerCase())
      );
      setFilteredAssessments(filtered);
    }
  }, [debouncedValue, allAssessments]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteAssessment = async () => {
    try {
      // Mock deletion - in real app, this would delete the assessment
      setAllAssessments(allAssessments.filter(a => a.id !== deletingAssessment.id));
      setFilteredAssessments(filteredAssessments.filter(a => a.id !== deletingAssessment.id));
      toast.success('Assessment deleted successfully');
      setDeletingAssessment(null);
    } catch (error) {
      console.error('Error deleting assessment:', error);
      toast.error('Failed to delete assessment');
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Build and manage job-specific assessments and quizzes
          </p>
        </div>
        <div className="flex space-x-2">
          <Link to="/jobs">
            <Button variant="outline">
              <BriefcaseIcon className="h-5 w-5 mr-2" />
              View Jobs
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardBody>
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <SearchInput
                value={searchValue}
                onChange={handleSearchChange}
                placeholder="Search assessments by title or job..."
                loading={isSearching}
                className="w-full"
              />
            </div>
            {searchValue && (
              <Button
                variant="outline"
                onClick={() => handleSearchChange('')}
              >
                Clear
              </Button>
            )}
          </div>
          
          {/* Search results info */}
          {searchValue && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                <span>Searching for: <strong>"{searchValue}"</strong></span>
              </div>
              <span>
                {isSearching ? 'Searching...' : `${filteredAssessments.length} assessment${filteredAssessments.length !== 1 ? 's' : ''} found`}
              </span>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card>
          <CardBody>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ClipboardDocumentListIcon className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Assessments
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {allAssessments.length}
                  </dd>
                </dl>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <BriefcaseIcon className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Jobs
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {jobs.length}
                  </dd>
                </dl>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <EyeIcon className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Responses
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {allAssessments.reduce((sum, assessment) => sum + assessment.responseCount, 0)}
                  </dd>
                </dl>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Assessments List */}
      <div className="grid gap-6">
        {filteredAssessments.length === 0 ? (
          <Card>
            <CardBody>
              <div className="text-center py-12">
                <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No assessments found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Assessments will appear here once you create them for your jobs.
                </p>
                <div className="mt-6">
                  <Link to="/jobs">
                    <Button>
                      <BriefcaseIcon className="h-5 w-5 mr-2" />
                      View Jobs
                    </Button>
                  </Link>
                </div>
              </div>
            </CardBody>
          </Card>
        ) : (
          filteredAssessments.map((assessment) => (
            <Card key={assessment.id}>
              <CardBody>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900">
                        {assessment.title}
                      </h3>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <p className="mt-1 text-sm text-gray-500">
                      For: {assessment.jobTitle}
                    </p>
                    
                    <div className="mt-3 flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <ClipboardDocumentListIcon className="h-4 w-4 mr-1" />
                        {assessment.questionCount} questions
                      </div>
                      <div className="flex items-center">
                        <EyeIcon className="h-4 w-4 mr-1" />
                        {assessment.responseCount} responses
                      </div>
                      <div className="flex items-center">
                        <span>Created {new Date(assessment.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="ml-4 flex items-center space-x-2">
                    <Link to={`/assessments/${assessment.jobId}`}>
                      <Button variant="outline" size="sm">
                        <EyeIcon className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </Link>
                    
                    <Link to={`/assessments/${assessment.jobId}`}>
                      <Button variant="outline" size="sm">
                        <PencilIcon className="h-4 w-4" />
                      </Button>
                    </Link>
                    
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeletingAssessment(assessment)}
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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingAssessment}
        onClose={() => setDeletingAssessment(null)}
        title="Delete Assessment"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-500">
            Are you sure you want to delete "{deletingAssessment?.title}"? This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeletingAssessment(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteAssessment}>
            Delete
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}