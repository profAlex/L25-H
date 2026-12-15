export class CreateSQLQuestionDto {
    body: string;
    correctAnswers: string[];
}

export class UpdateQuestionInputDto {
    body: string;
    correctAnswers: string[];
}

export class SQLQuestion {
    id: string;
    body: string;
    correctAnswers: string[];
    published: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;

    static createInstance(dto: CreateSQLQuestionDto): SQLQuestion {
        const new_question = new SQLQuestion();
        // ID генерируется на уровне БД (UUID) или задаётся до сохранения
        new_question.body = dto.body;
        new_question.correctAnswers = [...dto.correctAnswers];
        new_question.published = false;
        new_question.createdAt = new Date();
        new_question.updatedAt = new Date();
        new_question.deletedAt = null;

        return new_question;
    }

    static reconstructInstance(raw: any): SQLQuestion {
        const question = new SQLQuestion();
        question.id = raw.id;
        question.body = raw.body;

        const rawAnswers = raw.correct_answers ?? raw.correctAnswers;
        question.correctAnswers = Array.isArray(rawAnswers) ? [...rawAnswers] : [];

        question.published = Boolean(raw.published);

        const rawCreatedAt = raw.created_at ?? raw.createdAt;
        const rawUpdatedAt = raw.updated_at ?? raw.updatedAt;
        const rawDeletedAt = raw.deleted_at ?? raw.deletedAt;

        question.createdAt = rawCreatedAt ? new Date(rawCreatedAt) : new Date();
        question.updatedAt = rawUpdatedAt ? new Date(rawUpdatedAt) : new Date();
        question.deletedAt = rawDeletedAt ? new Date(rawDeletedAt) : null;

        return question;
    }

    makeDeleted(): void {
        if (this.deletedAt !== null) {
            return;
        }
        this.deletedAt = new Date();
        this.updatedAt = new Date();
    }

    updateQuestion(dto: UpdateQuestionInputDto): void {
        let is_changed = false;

        if (dto.body !== this.body) {
            this.body = dto.body;
            is_changed = true;
        }

        const is_answers_changed =
            this.correctAnswers.length !== dto.correctAnswers.length ||
            dto.correctAnswers.some((answer, index) => answer !== this.correctAnswers[index]);

        if (is_answers_changed) {
            this.correctAnswers = [...dto.correctAnswers];
            is_changed = true;
        }

        if (is_changed) {
            this.updatedAt = new Date();
        }
    }

    updatePublishStatus(published: boolean): void {
        if (this.published === published) {
            return;
        }
        this.published = published;
        this.updatedAt = new Date();
    }
}