const { createController } = require('./controller_factory');

module.exports = {
    skill: createController('skill', {
        orderFields: ['id', 'name'],
        defaultOrder: { name: 'asc' },
    }),

    tag: createController('tag', {
        orderFields: ['id', 'name', 'slug'],
        defaultOrder: { name: 'asc' },
    }),

    post: createController('post', {
        orderFields: ['id', 'title', 'createdAt'],
        defaultOrder: { createdAt: 'desc' },
        slugLookup: true,
    }),

    series: createController('series', {
        orderFields: ['id', 'title', 'createdAt'],
        defaultOrder: { createdAt: 'desc' },
        slugLookup: true,
    }),

    test: createController('test', {
        orderFields: ['id', 'title', 'createdAt'],
        defaultOrder: { createdAt: 'desc' },
    }),

    question: createController('question', {
        orderFields: ['id', 'questionText', 'testId'],
        defaultOrder: { id: 'asc' },
    }),

    option: createController('option', {
        orderFields: ['id', 'optionText', 'questionId'],
        defaultOrder: { id: 'asc' },
    }),

    course: createController('course', {
        orderFields: ['id', 'title', 'createdAt'],
        defaultOrder: { createdAt: 'desc' },
        slugLookup: true,
    }),

    courseStep: createController('courseStep', {
        orderFields: ['id', 'courseId', 'stepNumber'],
        defaultOrder: { stepNumber: 'asc' },
    }),

    skillTree: createController('skillTree', {
        orderFields: ['id', 'title'],
        defaultOrder: { title: 'asc' },
    }),

    skillTreeNode: createController('skillTreeNode', {
        orderFields: ['id', 'skillTreeId', 'positionX', 'positionY'],
        defaultOrder: { positionY: 'asc' },
    }),

    card: createController('card', {
        orderFields: ['id', 'title'],
        defaultOrder: { title: 'asc' },
    }),

    userStepProgress: createController('userStepProgress', {
        orderFields: [
            'id',
            'userId',
            'courseStepId',
            'status',
            'updatedAt',
        ],
        defaultOrder: { updatedAt: 'desc' },
    }),

    userCourseProgress: createController('userCourseProgress', {
        orderFields: [
            'id',
            'userId',
            'courseId',
            'status',
            'completionPercentage',
            'updatedAt',
        ],
        defaultOrder: { updatedAt: 'desc' },
    }),
};