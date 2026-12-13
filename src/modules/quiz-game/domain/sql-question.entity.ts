export class CreateSQLQuestionDto {
    body: string;
    correct_answers: string[];
}

export class UpdateQuestionInputDto {
    body: string;
    correct_answers: string[];
}

export class SQLQuestion {
    id: string;
    body: string;
    correct_answers: string[];
    published: boolean;
    created_at: Date;
    updated_at: Date;
    deleted_at: Date | null;

    static createInstance(dto: CreateSQLQuestionDto): SQLQuestion {
        const new_question = new SQLQuestion();
        // ID генерируется на уровне БД (UUID) или задаётся до сохранения
        new_question.body = dto.body;
        new_question.correct_answers = [...dto.correct_answers];
        new_question.published = false;
        new_question.created_at = new Date();
        new_question.updated_at = new Date();
        new_question.deleted_at = null;

        return new_question;
    }

    static reconstructInstance(raw: any): SQLQuestion {
        const question = new SQLQuestion();
        question.id = raw.id;
        question.body = raw.body;

        const raw_answers = raw.correct_answers ?? raw.correctAnswers;
        question.correct_answers = Array.isArray(raw_answers) ? [...raw_answers] : [];

        question.published = Boolean(raw.published);

        const raw_created_at = raw.created_at ?? raw.createdAt;
        const raw_updated_at = raw.updated_at ?? raw.updatedAt;
        const raw_deleted_at = raw.deleted_at ?? raw.deletedAt;

        question.created_at = raw_created_at ? new Date(raw_created_at) : new Date();
        question.updated_at = raw_updated_at ? new Date(raw_updated_at) : new Date();
        question.deleted_at = raw_deleted_at ? new Date(raw_deleted_at) : null;

        return question;
    }

    makeDeleted(): void {
        if (this.deleted_at !== null) {
            return;
        }
        this.deleted_at = new Date();
        this.updated_at = new Date();
    }

    updateQuestion(dto: UpdateQuestionInputDto): void {
        let is_changed = false;

        if (dto.body !== this.body) {
            this.body = dto.body;
            is_changed = true;
        }

        const is_answers_changed =
            this.correct_answers.length !== dto.correct_answers.length ||
            dto.correct_answers.some((answer, index) => answer !== this.correct_answers[index]);

        if (is_answers_changed) {
            this.correct_answers = [...dto.correct_answers];
            is_changed = true;
        }

        if (is_changed) {
            this.updated_at = new Date();
        }
    }

    updatePublishStatus(published: boolean): void {
        if (this.published === published) {
            return;
        }
        this.published = published;
        this.updated_at = new Date();
    }
}