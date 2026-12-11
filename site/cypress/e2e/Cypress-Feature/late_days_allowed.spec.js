describe('Test cases involving the late days allowed page', () => {
    describe('Test accessing page as a student', () => {
        beforeEach(() => {
            cy.visit(['sample', 'late_days']);
            cy.login('student');
        });

        it('should not allow access', () => {
            cy.get('.content').contains('You don\'t have access to this page');
        });
    });

    describe('Test accessing page as an instructor', () => {
        beforeEach(() => {
            cy.visit(['sample', 'late_days']);
            cy.login('instructor');
        });

        it('make sure the form is blank', () => {
            cy.get('#user_id').should('be.empty');
            cy.get('#datestamp').should('be.empty');
            cy.get('#late_days').should('be.empty');
            cy.get('#csv_option_overwrite_all').should('be.checked');
            cy.get('#empty-table').contains('No late days are currently entered');
        });

        it('check invalid user ID', () => {
            cy.get('#user_id').type('nonexistentuser123');
            cy.get('#user_id').blur();
            cy.get('input[type=submit]').click();
            cy.get('#error-0 > span').should('be.visible');
        });

        it('check invalid datestamp', () => {
            cy.get('#user_id').type('bitdiddle');
            cy.get('#user_id').blur();
            cy.get('#datestamp').type('this/isn\'t/a/date');
            cy.get('input[type=submit]').click();
            cy.get('#error-0 > span').should('be.visible');
        });

        it('blank late days are invalid', () => {
            cy.get('#user_id').type('bitdiddle');
            cy.get('#user_id').blur();
            cy.get('#datestamp').type('2021-01-01');
            cy.get('input[type=submit]').click();
            cy.get('#error-0 > span').should('be.visible');
        });

        it('negative late days are invalid', () => {
            cy.get('#user_id').type('bitdiddle');
            cy.get('#user_id').blur();
            cy.get('#datestamp').type('2021-01-01');
            cy.get('#user_id').click(); // dismiss the calendar view
            cy.get('#late_days').type('-1');
            cy.get('input[type=submit]').click();
            cy.get('#error-0 > span').should('be.visible');
        });

        it('correctly add a late day and then update it', () => {
            // add some late days for bitdiddle
            cy.get('#user_id').type('bitdiddle');
            cy.get('#user_id').blur();
            cy.get('#datestamp').type('2021-01-01');
            cy.get('#user_id').click(); // dismiss the calendar view
            cy.get('#late_days').type('3');
            cy.get('input[type=submit]').click();

            // make sure table has right values
            cy.get('#late-day-table > tbody > tr > :nth-child(1)').contains('bitdiddle');
            cy.get('#late-day-table > tbody > tr > :nth-child(2)').contains('Ben');
            cy.get('#late-day-table > tbody > tr > :nth-child(3)').contains('Bitdiddle');
            cy.get('#late-day-table > tbody > tr > :nth-child(4)').contains('3');
            cy.get('#late-day-table > tbody > tr > :nth-child(5)').contains('2021-01-01');

            // login as bitdiddle and check that they have proper number of late days
            cy.logout();
            cy.login('bitdiddle');
            cy.visit(['sample', 'late_table']);
            cy.get('#late-day-table > tbody > tr > :nth-child(2)').contains('2021-01-01');
            cy.get('#late-day-table > tbody > tr > :nth-child(8)').contains('+3');
            cy.get('#late-day-table > tbody > tr').last(':nth-child(8)').contains('3');

            // logout and log back in as the instructor
            cy.logout();
            cy.login('instructor');
            cy.visit(['sample', 'late_days']);

            // update the number of late days
            cy.get('#user_id').type('bitdiddle');
            cy.get('#user_id').blur();
            cy.get('#datestamp').type('2021-01-01');
            cy.get('#user_id').click(); // dismiss the calendar view
            cy.get('#late_days').clear();
            cy.get('#late_days').type('5');
            cy.get('input[type=submit]').click();
            cy.reload(); // make sure the late day registered

            // make sure the table has the updated values
            cy.get('#late-day-table > tbody > tr > :nth-child(1)').contains('bitdiddle');
            cy.get('#late-day-table > tbody > tr > :nth-child(2)').contains('Ben');
            cy.get('#late-day-table > tbody > tr > :nth-child(3)').contains('Bitdiddle');
            cy.get('#late-day-table > tbody > tr > :nth-child(4)').contains('5');
            cy.get('#late-day-table > tbody > tr > :nth-child(5)').contains('2021-01-01');

            // logout and log back in as bitdiddle to make sure the number of late days has been updated correctly
            cy.logout();
            cy.login('bitdiddle');
            cy.visit(['sample', 'late_table']);
            cy.get('#late-day-table > tbody > tr > :nth-child(2)').contains('2021-01-01');
            cy.get('#late-day-table > tbody > tr > :nth-child(8)').contains('+5');
            cy.get('#late-day-table > tbody > tr').last(':nth-child(8)').contains('5');

            // logout and log back in as the instructor
            cy.logout();
            cy.login('instructor');
            cy.visit(['sample', 'late_days']);

            // delete the late day
            cy.get('#Delete').click();
            cy.reload(); // make sure the late day removal was registered

            // assert that the table is now empty
            cy.get('#empty-table').contains('No late days are currently entered');

            // logout and log back in as bitdiddle to make sure there are no remaining late days
            cy.logout();
            cy.login('bitdiddle');
            cy.visit(['sample', 'late_table']);
            cy.reload(); // just a quick pause to make sure the page has loaded fully
            cy.get('#late-day-table > tbody > tr').last(':nth-child(8)').contains('0');
        });
    });

    describe('Test viewing all submittable gradeables on My Late Days', () => {
        let restore_open_homework = false;
        let cleanup_unteamed_gradeable = false;
        const unteamed_gradeable_id = 'late_days_unteamed_team';
        const unteamed_gradeable_title = 'Unteamed Team Test';

        afterEach(() => {
            if (!restore_open_homework && !cleanup_unteamed_gradeable) {
                return;
            }
            cy.logout();
            cy.login('instructor');
            if (cleanup_unteamed_gradeable) {
                cy.visit(['sample']);
                cy.get('body').then(($body) => {
                    if ($body.find(`[data-testid="${unteamed_gradeable_id}"] [title="Delete Gradeable"]`).length > 0) {
                        cy.get(`[data-testid="${unteamed_gradeable_id}"] [title="Delete Gradeable"]`).click();
                        cy.get('[data-testid="confirm-delete-gradeable"]').click();
                        cy.get(`[data-testid="${unteamed_gradeable_id}"] [title="Delete Gradeable"]`).should('not.exist');
                    }
                });
                cy.wrap(null).then(() => {
                    cleanup_unteamed_gradeable = false;
                });
            }
            if (restore_open_homework) {
                cy.visit(['sample', 'gradeable', 'open_homework', 'update?nav_tab=5']);
                cy.get('#yes_late_submission').check();
                cy.get('#save_status', { timeout: 25000 }).should('have.text', 'All Changes Saved');
                cy.wrap(null).then(() => {
                    restore_open_homework = false;
                });
            }
            cy.logout();
        });

        it('shows team gradeables without a team and no-late-submission gradeables', () => {
            cy.login('instructor');
            cy.visit(['sample', 'gradeable']);
            cy.get('#g_title').type(unteamed_gradeable_title);
            cy.get('#g_id').type(unteamed_gradeable_id);
            cy.get('#radio_ef_student_upload').check({ force: true });
            cy.get('#team_yes_radio', { timeout: 20000 }).check();
            cy.wrap(null).then(() => {
                cleanup_unteamed_gradeable = true;
            });
            cy.get('#create-gradeable-btn').click();
            cy.url({ timeout: 20000 }).should('include', `gradeable/${unteamed_gradeable_id}/update`);

            cy.get('#page_5_nav', { timeout: 20000 }).click();
            cy.get('[data-testid=ta-view-start-date]').clear();
            cy.get('[data-testid=ta-view-start-date]').type('1992-06-15{enter}');
            cy.get('[data-testid=save-status]', { timeout: 20000 }).should('have.text', 'All Changes Saved');

            cy.get('[data-testid=submission-open-date]').clear();
            cy.get('[data-testid=submission-open-date]').type('2004-12-18{enter}');
            cy.get('[data-testid=save-status]', { timeout: 20000 }).should('have.text', 'All Changes Saved');

            cy.get('[data-testid=submission-due-date]').clear();
            cy.get('[data-testid=submission-due-date]').type('9996-12-31 23:59:59{enter}');
            cy.get('[data-testid=save-status]', { timeout: 20000 }).should('have.text', 'All Changes Saved');

            cy.get('[data-testid=late-days]').clear();
            cy.get('[data-testid=late-days]').type('2{enter}');
            cy.get('[data-testid=save-status]', { timeout: 20000 }).should('have.text', 'All Changes Saved');

            // Disable late submissions on Open Homework and verify both gradeables remain visible
            cy.visit(['sample', 'gradeable', 'open_homework', 'update?nav_tab=5']);
            cy.get('#no_late_submission').check();
            cy.wrap(null).then(() => {
                restore_open_homework = true;
            });
            cy.get('#save_status', { timeout: 25000 }).should('have.text', 'All Changes Saved');
            cy.logout();

            cy.login('student');
            cy.visit(['sample', 'late_table']);
            cy.get('#late-day-table td[data-before-content="Event/Assignment"]')
                .contains(unteamed_gradeable_title)
                .siblings('td[data-before-content="Max Late Days"]')
                .should('have.text', '2');
            cy.get('#late-day-table td[data-before-content="Event/Assignment"]')
                .contains('Open Homework')
                .siblings('td[data-before-content="Max Late Days"]')
                .should('have.text', 'No late submissions');
        });
    });
});
