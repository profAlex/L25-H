// import of this config module must be on top of imports list
import { configModule } from './config';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserAccountsModule } from './modules/user-accounts/user-accounts.module';
import { MongooseModule } from '@nestjs/mongoose';
import { TestingModule } from './modules/testing/testing.module';
import { BloggersPlatformModule } from './modules/bloggers-platform/bloggers-platform.module';
import { CoreModule } from './core/core.module';
import { AuthorisationModule } from './modules/authorisation/authorisation.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { APP_FILTER } from '@nestjs/core';
import { AllHttpExceptionsFilter } from './core/exceptions/filters/all-exceptions.filter';
import { DomainHttpExceptionsFilter } from './core/exceptions/filters/domain-exceptions.filter';
import { CqrsModule } from '@nestjs/cqrs';
import { AppConfig } from './core/app.config';
import { SecurityDevicesModule } from './modules/security/security.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizGameModule } from './modules/quiz-game/quiz-game.module';

@Module({
    //все модули должны быть заимпортированы в корневой модуль, либо напрямую, либо по цепочке (через другие модули)
    imports: [
        CqrsModule.forRoot(), // такое объявление делает его глобальным и шину можно инжектить везде

        TypeOrmModule.forRootAsync({
            inject: [AppConfig],
            useFactory: async (appConfig: AppConfig) => {
                return {
                    type: 'postgres',
                    url: appConfig.POSTGRES_URI, // <--- В TypeORM параметр называется именно `url`, а не `uri, как в нашем конфиге`
                    ssl: {
                        rejectUnauthorized: false, // Необходим для Neon/Supabase
                    },
                    autoLoadEntities: true, // надо поменять на false убдет когда будем полноценно использовать TypeORM
                    synchronize: false, // надо поменять на false убдет когда будем полноценно использовать TypeORM
                    logging: false,
                };
            },
        }),
        UserAccountsModule,
        TestingModule,
        BloggersPlatformModule,
        AuthorisationModule,
        NotificationsModule,
        configModule,
        CoreModule,
        SecurityDevicesModule,
        QuizGameModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        //важен порядок регистрации! Первым сработает DomainHttpExceptionsFilter!
        {
            provide: APP_FILTER,
            useClass: AllHttpExceptionsFilter,
        },
        {
            provide: APP_FILTER,
            useClass: DomainHttpExceptionsFilter,
        },
        AppConfig,
    ],
})
export class AppModule {}
