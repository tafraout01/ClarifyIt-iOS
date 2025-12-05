-- Migration: Add project_type and math_solution columns to projects table
-- This enables saving math solutions as projects separate from analysis projects

-- Add project_type column (defaults to 'analysis' for backward compatibility)
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS project_type TEXT DEFAULT 'analysis' CHECK (project_type IN ('analysis', 'math'));

-- Add math_solution column to store math solution data as JSONB
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS math_solution JSONB;

-- Create index on project_type for faster filtering
CREATE INDEX IF NOT EXISTS idx_projects_project_type ON projects(project_type);

-- Update existing projects to have project_type = 'analysis' (if NULL)
UPDATE projects 
SET project_type = 'analysis' 
WHERE project_type IS NULL;

-- Add comment to document the columns
COMMENT ON COLUMN projects.project_type IS 'Type of project: analysis or math';
COMMENT ON COLUMN projects.math_solution IS 'JSONB data containing math solution details (recognizedProblem, finalAnswer, solutionSteps, keyConcepts, practiceProblems)';


