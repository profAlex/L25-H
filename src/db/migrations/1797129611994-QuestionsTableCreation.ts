import { MigrationInterface, QueryRunner } from "typeorm";

export class QuestionsTableCreation1797129611994 implements MigrationInterface {
    name = 'QuestionsTableCreation1797129611994'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "questions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL DEFAULT '1', "body" character varying(500) NOT NULL, "correct_answers" jsonb NOT NULL DEFAULT '[]', "published" boolean NOT NULL DEFAULT false, CONSTRAINT "CHK_79b6fe66be1c95c312055a4df3" CHECK (char_length("body") >= 60), CONSTRAINT "PK_08a6d4b0f49ff300bf3a0ca60ac" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "questions"`);
    }

}
