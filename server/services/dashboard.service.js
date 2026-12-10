import { projectModel } from '../models/project.model.js';
import { epicModel } from '../models/epic.model.js';
import { storyModel } from '../models/story.model.js';
import { taskModel } from '../models/task.model.js';

export const dashboardService = {
    async getDashboardScope(userId) {
        const projects = await projectModel.findAllAccessible(userId);
        const projectIds = projects.map((p) => p.id);

        const epics = projectIds.length > 0 ? await epicModel.findByProjectIds(projectIds) : [];
        const epicIds = epics.map((e) => e.id);

        const stories = epicIds.length > 0 ? await storyModel.findByEpicIds(epicIds) : [];
        const storyIds = stories.map((s) => s.id);

        const tasks = storyIds.length > 0 ? await taskModel.findByStoryIds(storyIds) : [];

        const completedTasks = tasks.filter((t) => Boolean(t.done)).length;
        const pendingTasks = tasks.length - completedTasks;
        const progressPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

        const storiesInProgress = stories.filter(
            (s) => s.status === 'En progreso' || s.status === 'in_progress'
        ).length;
        const storiesDone = stories.filter(
            (s) => s.status === 'Finalizada' || s.status === 'done'
        ).length;
        const storiesTodo = stories.length - storiesInProgress - storiesDone;

        return {
            projects,
            epics,
            stories,
            tasks,
            kpis: {
                projectsCount: projects.length,
                epicsCount: epics.length,
                storiesCount: stories.length,
                storiesTodo,
                storiesInProgress,
                storiesDone,
                tasksCount: tasks.length,
                pendingTasks,
                completedTasks,
                progressPercent,
            },
        };
    },
};
