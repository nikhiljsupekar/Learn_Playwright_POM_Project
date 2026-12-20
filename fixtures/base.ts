import { AddEmployee } from "../pages/AddEmployeePage";
import { LoginPage } from "../pages/LoginPage";
import { test as base, expect } from '@playwright/test';

type PageFixtures = {
    loginPage: LoginPage;
    addEmployee: AddEmployee;
    loggedIn: void;
};

export const test = base.extend<PageFixtures>({

    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },

    addEmployee: async ({ page }, use) => {
        await use(new AddEmployee(page));
    },

    loggedIn: async ({ loginPage }, use) => {
        await loginPage.visit();
        await loginPage.loginUser();
        await expect(loginPage.dashboardText).toHaveText("Dashboard");
        await use();
    },
});

export { expect };
