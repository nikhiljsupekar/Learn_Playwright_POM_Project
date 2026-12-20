import { Page } from '@playwright/test';

export class AddEmployee {

    page: Page

    constructor(page: Page) {
        this.page = page
    }

    async addemployee() {
        await this.page.getByRole('link', { name: 'PIM' }).click();
        await this.page.getByRole('link', { name: 'Add Employee' }).click();
        await this.page.getByRole('textbox', { name: 'First Name' }).fill('test');
        await this.page.getByRole('textbox', { name: 'Middle Name' }).fill('test123');
        await this.page.getByRole('textbox', { name: 'Last Name' }).fill('test');
        await this.page.getByRole('button', { name: 'Save' }).click();
    }

    get getToastMsg() {
        return this.page.getByText('Successfully Saved');
    }
}
